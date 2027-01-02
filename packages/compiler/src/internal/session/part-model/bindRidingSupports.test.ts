import { AutoMovieGeometryEnvironment, AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartSpace,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { collectionKey } from "../../records/inputs/collectionKey";
import { createBlockRig } from "../../test/trial/createBlockRig";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import { bindRidingSupports } from "./bindRidingSupports";
import { buildEnvironmentRidingPlaces } from "./buildEnvironmentRidingPlaces";
import { hasSpaceRide } from "./hasSpaceRide";
import { resolveOccurrencePathForReplacement } from "./resolveOccurrencePathForReplacement";
import { resolveStagingRidingSupports } from "./resolveStagingRidingSupports";

const UNIT_Q = [0, 0, 0, 1] as const;

const leafPart = (
  size: number,
  ports: IAutoMoviePartLeaf["ports"] = {},
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: size, height: size, depth: size },
    color: "#8899aa",
    roughness: 0.5,
    weight: { type: "measured", kg: 2 },
  },
  ports,
});

describe("bindRidingSupports (#8811)", (): void => {
  test.each([8, 16])("binds %i occupied cabins in one pass over their paths and repeat", (count) => {
    const space: IAutoMoviePartSpace = {
      type: "space", id: "yard",
      places: [{ name: "train", frame: { xyz: [3, 0, 0], xyzw: UNIT_Q }, use: { part: leafPart(1) } }],
      children: [{
        name: "cabin", ride: { part: ["train"] },
        repeat: { count, relation: {
          type: "chain", first: { xyz: [3, 1, 0], xyzw: UNIT_Q }, step: { xyz: [2, 0, 0], xyzw: UNIT_Q },
        } },
        space: {
          type: "space", id: "cab",
          places: [{ name: "seat", frame: { xyz: [0.25, 0, 0], xyzw: UNIT_Q }, use: { part: leafPart(0.2) } }],
        },
      }],
    };
    const result = AutoMovieGeometryModel.resolvePartSpace({ space });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    let paths = 0;
    const ridingPlaces = result.value.ridingPlaces!.map((ride) => ({
      ...ride,
      get path() {
        ++paths;
        return ride.path;
      },
    }));
    const rig = { type: "reference", target: "rig", id: "block" } as const;
    const bodies = Array.from({ length: count }, (_, i): IAutoMovieStagingBody => ({
      id: "seat" + i, rig, replaces: { path: ["cabin", "seat"], iterations: [i] },
    }));
    bodies.push({ id: "train", rig, fixed: true, replaces: { path: ["train"], iterations: [] } });
    using expansions = vi.spyOn(AutoMovieGeometryEnvironment, "expandPartSpaceRepeat");
    const bound = bindRidingSupports({
      bodies, space, placed: { ...result.value, ridingPlaces }, internalId: (stem) => stem,
    });
    assert.deepEqual(bound.supports.map(({ rider, carrier, localOffset }) => [
      rider, carrier, localOffset.position.x,
    ]), Array.from({ length: count }, (_, i) => ["seat" + i, "train", 0.25 + 2 * i]));
    assert.deepEqual([expansions.mock.calls.length, paths], [1, count]);
  });

  test("binds ports, repeated cabins, delayed from, and keeps default support alongside future seats or unrelated goals", (): void => {
    const space: IAutoMoviePartSpace = {
      type: "space",
      id: "train-yard",
      places: [
        {
          name: "loco",
          frame: { xyz: [1, 0, 0], xyzw: UNIT_Q },
          use: {
            part: leafPart(1, {
              hitch: {
                frame: { xyz: [0, 0.5, 0], xyzw: UNIT_Q },
                accepts: "support",
              },
            }),
          },
        },
      ],
      children: [
        {
          name: "cabin",
          ride: { part: ["loco"], port: "hitch" },
          repeat: {
            count: 2,
            relation: {
              type: "chain",
              first: { xyz: [1, 0.5, 0], xyzw: UNIT_Q },
              step: { xyz: [2, 0, 0], xyzw: UNIT_Q },
            },
          },
          space: {
            type: "space",
            id: "cabin-space",
            places: [
              {
                name: "passenger",
                frame: { xyz: [0.25, 0.5, 0], xyzw: UNIT_Q },
                use: { part: leafPart(0.3) },
              },
            ],
          },
        },
      ],
    };

    assert.equal(hasSpaceRide(space), true);
    const resolved = AutoMovieGeometryModel.resolvePartSpace({ space });
    assert.ok(resolved.success && resolved.value !== null);
    const placed = resolved.value;

    // Resolve repeated path via `iterations: [1]` -> ["cabin", "1", "passenger"].
    assert.deepEqual(
      resolveOccurrencePathForReplacement(
        { path: ["cabin", "passenger"], iterations: [1] },
        space,
      ),
      ["cabin", "1", "passenger"],
    );

    const bodies: readonly IAutoMovieStagingBody[] = [
      {
        id: "locoBody",
        rig: { type: "reference", target: "rig", id: "loco-rig" },
        replaces: { path: ["loco"], iterations: [] },
      },
      {
        id: "rider0",
        rig: { type: "reference", target: "rig", id: "rider-rig" },
        replaces: {
          path: ["cabin", "passenger"],
          iterations: [0],
          from: { type: "instant", id: "board" },
        },
      },
      {
        id: "rider1",
        rig: { type: "reference", target: "rig", id: "rider-rig" },
        replaces: { path: ["cabin", "passenger"], iterations: [1] },
      },
      {
        id: "fixedRider",
        rig: { type: "reference", target: "rig", id: "rider-rig" },
        fixed: true,
        replaces: { path: ["cabin", "passenger"], iterations: [0] },
      },
    ];

    const bound = bindRidingSupports({
      bodies,
      placed,
      space,
      internalId: (stem) => stem,
    });

    // Both repeated non-fixed riders bind to locoBody with port-folded localOffset; fixed body skipped.
    assert.deepEqual(
      bound.supports.map((s) => [
        s.rider,
        s.carrier,
        s.from !== undefined && s.from.type === "instant" ? s.from.id : null,
      ]),
      [
        ["rider0", "locoBody", "board"],
        ["rider1", "locoBody", null],
      ],
    );
    // Rider 0 rests at world (1 + 0.25, 0.5 + 0.5, 0) = (1.25, 1.0, 0); loco rests at (1, 0, 0) -> local (0.25, 1.0, 0).
    assert.ok(Math.abs(bound.supports[0]!.localOffset.position.x - 0.25) < 1e-9);
    assert.ok(Math.abs(bound.supports[0]!.localOffset.position.y - 1.0) < 1e-9);
    // Rider 1 rests 2m further in +X -> local (2.25, 1.0, 0).
    assert.ok(Math.abs(bound.supports[1]!.localOffset.position.x - 2.25) < 1e-9);
    assert.ok(Math.abs(bound.supports[1]!.localOffset.position.y - 1.0) < 1e-9);

    // Environment riding-place projection folds the nonzero port restFrame into carrierWorldFrame and worldFrame.
    const envRides = buildEnvironmentRidingPlaces(placed);
    assert.equal(envRides.length, 2);
    assert.ok(Math.abs(envRides[0]!.carrierWorldFrame!.position.x - 1) < 1e-9);
    assert.ok(Math.abs(envRides[0]!.carrierWorldFrame!.position.y - 0.5) < 1e-9);
    assert.ok(Math.abs(envRides[0]!.worldFrame!.position.x - 1) < 1e-9);
    assert.ok(Math.abs(envRides[0]!.worldFrame!.position.y - 0.5) < 1e-9);

    // Direct staging resolver shares the same binder and does NOT suppress riders when authored goals/future seats exist.
    const envDecl: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "yard-env",
      entries: [],
      space,
    };
    const directStaging: IAutoMovieStaging = {
      type: "staging",
      id: "direct-ride",
      tolerance: { distance: 0.005, angle: 1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      bodies: [
        {
          id: "yard",
          rig: { type: "reference", target: "environment", id: "yard-env" },
          fixed: true,
        },
        ...bodies,
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "board", at: { type: "second", second: 0.5 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        // Unrelated goal on rider0 must NOT suppress rider0's default riding support.
        {
          type: "goal",
          id: "wave",
          when: { type: "moment", at: { type: "instant", id: "board" } },
          aim: {
            type: "frame",
            in: { type: "world" },
            frame: { type: "body", body: "rider0" },
            hold: {
              x: { type: "open" },
              y: { type: "held", value: 1 },
              z: { type: "open" },
              turnX: { type: "open" },
              turnY: { type: "open" },
              turnZ: { type: "open" },
            },
          },
        },
      ],
    };
    let spaceCalls = 0;
    const directSupports = resolveStagingRidingSupports({
      staging: directStaging,
      readEnvironment: (id) => (id === "yard-env" ? envDecl : undefined),
      resolveSpace: () => {
        ++spaceCalls;
        return placed;
      },
    });
    assert.equal(spaceCalls, 1);
    assert.deepEqual(
      directSupports.map((s) => [s.rider, s.carrier]),
      [
        ["rider0", "locoBody"],
        ["rider1", "locoBody"],
      ],
    );

    const scope = [{ type: "production", id: "east/yard" }];
    const seen: unknown[] = [];
    const references = [undefined, scope, scope].map((owners, index): IAutoMovieStagingBody => ({
      id: "yard" + index,
      fixed: true,
      rig: { type: "reference", target: "environment", id: "yard-env", ...(owners && { scope: owners }) },
    }));
    const repeated = resolveStagingRidingSupports({
      staging: { ...directStaging, bodies: [...references, ...bodies] },
      readEnvironment: (id, owners) => {
        seen.push([id, owners]);
        return owners === undefined ? undefined : { space };
      },
      resolveSpace: () => placed,
    });
    assert.deepEqual(seen, [["yard-env", undefined], ["yard-env", scope], ["yard-env", scope]]);
    assert.deepEqual(repeated, directSupports);

    // Zero-work guard: space without `ride` never invokes `resolveSpace`.
    const staticSpace: IAutoMoviePartSpace = { type: "space", id: "flat", places: [] };
    assert.equal(hasSpaceRide(staticSpace), false);
    let staticCalls = 0;
    const none = resolveStagingRidingSupports({
      staging: directStaging,
      readEnvironment: () => ({ type: "environment", id: "yard-env", entries: [], space: staticSpace }),
      resolveSpace: () => {
        ++staticCalls;
        return placed;
      },
    });
    assert.equal(staticCalls, 0);
    assert.deepEqual(none, []);
  });

  test("wires direct installStaging riding supports end-to-end with timed takeover and incompatible-weld diagnostics (#8811)", (): void => {
    const unitRot = { x: 0, y: 0, z: 0, w: 1 };
    const boxRig = (id: string, half: number): IAutoMovieRig =>
      createBlockRig({
        id,
        half: { x: half, y: half, z: half },
        mass: 1,
        sites: [],
      });

    const space: IAutoMoviePartSpace = {
      type: "space",
      id: "ferry-space",
      places: [
        {
          name: "ferry",
          frame: { xyz: [0, 0, 0], xyzw: UNIT_Q },
          use: { part: leafPart(2) },
        },
      ],
      children: [
        {
          name: "deck",
          ride: { part: ["ferry"] },
          frame: { xyz: [0, 0.5, 0], xyzw: UNIT_Q },
          space: {
            type: "space",
            id: "deck-space",
            places: [
              {
                name: "crate",
                frame: { xyz: [0.3, 0.2, 0], xyzw: UNIT_Q },
                use: { part: leafPart(0.4) },
              },
            ],
          },
        },
      ],
    };

    const envDecl: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "harbor",
      entries: [],
      space,
    };

    const makeStaging = (crateStartX: number): IAutoMovieStaging => ({
      type: "staging",
      id: "harbor-crossing",
      tolerance: { distance: 0.005, angle: 1, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "env",
          rig: { type: "reference", target: "environment", id: "harbor" },
          fixed: true,
          start: {
            in: { type: "world" },
            place: { position: { x: 0, y: 0, z: 0 }, rotation: unitRot },
          },
        },
        {
          id: "ferryBody",
          rig: { type: "reference", target: "rig", id: "ferry-rig" },
          replaces: { path: ["ferry"], iterations: [] },
          start: {
            in: { type: "world" },
            place: { position: { x: 0, y: 0, z: 0 }, rotation: unitRot },
          },
        },
        {
          id: "crateBody",
          rig: { type: "reference", target: "rig", id: "crate-rig" },
          replaces: { path: ["deck", "crate"], iterations: [] },
          start: {
            in: { type: "world" },
            place: { position: { x: crateStartX, y: 0.7, z: 0 }, rotation: unitRot },
          },
        },
      ],
      statements: [
        { type: "instant", id: "t0", at: { type: "second", second: 0 } },
        { type: "instant", id: "t1", at: { type: "second", second: 1 } },
        { type: "instant", id: "t2", at: { type: "second", second: 2 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        // Leg 1: ferry moves smoothly from x = 0 to x = 2 over [0, 1] (zero velocity at t1).
        {
          type: "path",
          id: "ferry-leg1",
          during: {
            type: "interval",
            from: { type: "instant", id: "t0" },
            to: { type: "instant", id: "t1" },
          },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "ferryBody" },
            in: { type: "world" },
            attitude: {
              type: "keyed",
              keys: [
                { at: { type: "instant", id: "t0" }, rotation: unitRot },
                { at: { type: "instant", id: "t1" }, rotation: unitRot },
              ],
            },
            points: [
              { place: { x: 0, y: 0, z: 0 } },
              { place: { x: 2, y: 0, z: 0 } },
            ],
          },
        },
        // Leg 2: ferry continues smoothly from x = 2 to x = 4 over [1, 2].
        {
          type: "path",
          id: "ferry-leg2",
          during: {
            type: "interval",
            from: { type: "instant", id: "t1" },
            to: { type: "instant", id: "t2" },
          },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "ferryBody" },
            in: { type: "world" },
            attitude: {
              type: "keyed",
              keys: [
                { at: { type: "instant", id: "t1" }, rotation: unitRot },
                { at: { type: "instant", id: "t2" }, rotation: unitRot },
              ],
            },
            points: [
              { place: { x: 2, y: 0, z: 0 } },
              { place: { x: 4, y: 0, z: 0 } },
            ],
          },
        },
        // Future seat takeover at [t1, t2] holds crateBody on world at x = 2.3;
        // crate must still ride the ferry during [0, 1) and never lose its initial ride.
        {
          type: "relation",
          id: "dock-seat",
          during: {
            type: "interval",
            from: { type: "instant", id: "t1" },
            to: { type: "instant", id: "t2" },
          },
          a: {
            type: "offset",
            from: { type: "world" },
            by: { position: { x: 2.3, y: 0.7, z: 0 }, rotation: unitRot },
          },
          b: { type: "body", body: "crateBody" },
          meet: "frames",
        },
      ],
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(
      compiler.replace([
        envDecl,
        boxRig("ferry-rig", 1),
        boxRig("crate-rig", 0.2),
        makeStaging(0.3),
      ]).success,
    );

    const compiled = compiler.staging.compile({ staging: "harbor-crossing" });
    assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
    // Count selections on the actual environment member, including absent fields.
    // The limit pass still needs the complete declaration after riding support.
    const full = [
      "entries", "axes", "choices", "couplings", "lightSets", "seed", "frame",
      "space", "controlLimits", "sights", "openings", "links",
    ];
    const checkReads = (props: AutoMovieCompiler.IProps, projected: boolean, trace = false): void => {
      const session = createSession(props, productionServices);
      const { database } = session;
      try {
        const view = session.open("");
        assert.ok(database.submit("", [
          envDecl, boxRig("ferry-rig", 1), boxRig("crate-rig", 0.2), makeStaging(0.3),
        ]).success);
        const harbor = database.snapshot("")!.collections.get(collectionKey("environment"))!.members.get("harbor")!;
        using reads = vi.spyOn(harbor.fields, "get");
        const compile = () => view.staging.compile({ staging: "harbor-crossing" });
        const answer = trace ? view.trace!(compile).value : compile();
        const fields = reads.mock.calls.map(([name]) => name);
        const count = (sequence: readonly string[]): number =>
          fields.filter((_, i) => sequence.every((name, j) => fields[i + j] === name)).length;
        assert.deepEqual(answer, compiled);
        assert.equal(count(["entries", "space"]), projected ? 1 : 0);
        assert.equal(count(full), projected ? 1 : 2);
        assert.equal(count(["controlLimits", "space", ...full]), 1);
      } finally {
        database.close();
      }
    };
    checkReads({}, true);
    checkReads({}, false, true);
    const observed: string[] = [];
    checkReads({ observe: ({ name }) => { observed.push(name); } }, false);
    assert.ok(observed.includes("stagingCompilation.played"));
    const trial = AutoMovieCompiler.createJobTrial();
    checkReads({ trial: () => trial }, false);
    assert.ok(trial.usage().spent.dependencies > 0);
    assert.equal(trial.usage().exceeded, null);
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({
      motion: compiled.value.motion,
    });
    assert.ok(prepared.success);
    const ferryIdx = compiled.value.motion.bodies.findIndex((b) => b.id === "ferryBody");
    const crateIdx = compiled.value.motion.bodies.findIndex((b) => b.id === "crateBody");
    assert.ok(ferryIdx >= 0 && crateIdx >= 0);

    // At t = 0.5 (before takeover at t = 1): ferry is at x = 1, crate rides at x = 1.3.
    const mid = prepared.value.read({ second: 0.5, side: "right", rates: false });
    const ferryMid = mid.bodies[ferryIdx];
    const crateMid = mid.bodies[crateIdx];
    assert.ok(ferryMid?.type === "present" && crateMid?.type === "present");
    assert.ok(Math.abs(ferryMid.frames[0]! - 1.0) < 1e-3, `ferryMid.x=${ferryMid.frames[0]}`);
    assert.ok(Math.abs(crateMid.frames[0]! - 1.3) < 1e-2, `crateMid.x=${crateMid.frames[0]}`);
    assert.ok(Math.abs(crateMid.frames[1]! - 0.7) < 1e-2, `crateMid.y=${crateMid.frames[1]}`);

    // At t = 1.5 (after dock-seat takeover at t = 1): ferry is at x = 3, crate stays docked at x = 2.3.
    const late = prepared.value.read({ second: 1.5, side: "right", rates: false });
    const ferryLate = late.bodies[ferryIdx];
    const crateLate = late.bodies[crateIdx];
    assert.ok(ferryLate?.type === "present" && crateLate?.type === "present");
    assert.ok(Math.abs(ferryLate.frames[0]! - 3.0) < 1e-3, `ferryLate.x=${ferryLate.frames[0]}`);
    assert.ok(Math.abs(crateLate.frames[0]! - 2.3) < 1e-2, `crateLate.x=${crateLate.frames[0]}`);

    // Negative control: starting crate 0.5m off its riding weld without a transition emits a conflict diagnostic.
    assert.ok(compiler.update(makeStaging(0.8)).success);
    const badWeld = compiler.staging.compile({ staging: "harbor-crossing" });
    assert.equal(badWeld.success, false);
    assert.ok(
      badWeld.errors.some((e) => e.kind === "conflict"),
      JSON.stringify(badWeld.errors),
    );
  });
});
