import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePartSpace,
  IAutoMoviePhysicalShape,
  IAutoMovieStagingBody,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SLIDING_COMPILATION } from "../../test/SLIDING_COMPILATION";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { createBlockRig } from "../../test/trial/createBlockRig";
import { measurePartClearance } from "./measurePartClearance";
import { playedOpenings } from "./playedOpenings";

const UNIT_SCALE = { x: 1, y: 1, z: 1 } as const;
const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: UNIT_SCALE,
};

describe("playedOpenings and lazy clearance setup (C-G)", (): void => {
  test("prepares each resting solid bounds once across multiple openings", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);

      const wallFrame = (x: number): IAutoMovieTransform => ({
        translation: { x, y: 0, z: 2 },
        rotation: { x: 0, y: 0.7071067811865475, z: 0, w: 0.7071067811865476 },
        scale: UNIT_SCALE,
      });

      const makeOpening = (id: string, x: number): IAutoMovieGeometryPartSpaceCompiled.IOpening => ({
        path: [id, ...SALOON],
        localPath: SALOON,
        spacePath: [id],
        worldFrame: wallFrame(x),
        mountWorldFrame: wallFrame(x),
        mount: "mount",
        wallThickness: 0.2,
        endpoints: [[id, "wing", "ground", "west"], [id, "wing", "ground", "east"]],
        cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
        basePassage: [[-0.45, 0.4], [0.45, 0.4], [0.45, 1.6], [-0.45, 1.6]],
        passageSite: "way",
        mountFrameInModel: IDENTITY_TRANSFORM,
        modelWorldFrame: wallFrame(x),
        controls: [],
        replaced: false,
        compiled: {
          solids: {},
          joints: { root: "root", links: [{ id: "root", parent: null }], joints: [] },
        } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOpening["compiled"],
      });

      let extentReads: number = 0;
      const countedSolid = (id: string, x: number): IAutoMoviePhysicalShape => {
        const box = { x: 0.1, y: 0.1, z: 0.1 };
        const shape: IAutoMoviePhysicalShape = {
          kind: "box",
          id,
          material: "wood",
          halfExtents: box,
          transform: { position: { x, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        };
        Object.defineProperty(shape, "halfExtents", {
          enumerable: true,
          get() {
            ++extentReads;
            return box;
          },
        });
        return shape;
      };

      const makeOccurrence = (name: string, x: number): IAutoMovieGeometryPartSpaceCompiled.IOccurrence => ({
        path: [name],
        spacePath: [],
        activeStatic: true,
        replaced: false,
        worldFrame: IDENTITY_TRANSFORM,
        partFrame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        compiled: {
          solids: { root: [countedSolid(name, x)] },
        } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOccurrence["compiled"],
      });

      // 4 resting solids tested against 1 opening vs 3 openings: bounds preparation scales with solids (4), not O*S (12).
      const occurrences = [
        makeOccurrence("s0", 4),
        makeOccurrence("s1", 1),
        makeOccurrence("s2", 16),
        makeOccurrence("s3", 28),
      ];
      const oneOpening = [makeOpening("r0", 4)];
      const threeOpenings = [makeOpening("r0", 4), makeOpening("r1", 16), makeOpening("r2", 28)];

      extentReads = 0;
      const once = playedOpenings({ occurrences, openings: oneOpening }, [], new Map());
      assert.equal(extentReads, 0);
      assert.equal(once.get(JSON.stringify(["r0", ...SALOON]))?.rests.length, 1);
      const readsForOne: number = extentReads;
      assert.ok(readsForOne > 0);

      extentReads = 0;
      const three = playedOpenings({ occurrences, openings: threeOpenings }, [], new Map());
      assert.equal(extentReads, 0);
      assert.equal(three.get(JSON.stringify(["r0", ...SALOON]))?.rests.length, 1);
      assert.equal(three.get(JSON.stringify(["r1", ...SALOON]))?.rests.length, 1);
      assert.equal(three.get(JSON.stringify(["r2", ...SALOON]))?.rests.length, 1);
      assert.equal(extentReads, readsForOne);

      // Positive control: staging a scene with a broken wall environment reports the layout error without calling clearance().
      const space: IAutoMoviePartSpace = saloonRooms();
      const brokenSpace: IAutoMoviePartSpace = {
        ...space,
        children: space.children!.map((child, i) =>
          i === 0
            ? {
                ...child,
                space: {
                  ...child.space,
                  layout: {
                    type: "environment",
                    id: "broken-plan",
                    entries: [
                      {
                        type: "place",
                        id: "wing",
                        content: {
                          type: "building",
                          wallThickness: 0.2,
                          slabThickness: 0.1,
                          finish: { color: "#ffffff" },
                          levels: [
                            {
                              id: "ground",
                              height: 2.8,
                              rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
                              openings: [
                                {
                                  id: "saloon",
                                  kind: "door",
                                  wall: { from: "hall", to: "missing-room" },
                                  fill: { type: "void", width: 0.9, height: 2 },
                                },
                              ],
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              }
            : child,
        ),
      };
      const staged = compiler.parts.scene({
        space: brokenSpace,
        bodies: [{ id: "walker", rig: { type: "reference", target: "part-model", id: "crate" }, fixed: true }],
        body: "walker",
        seconds: 1,
        request: { ports: ["middle"], controls: [] },
        statements: [],
        bindings: [],
        attachments: [],
      });
      assert.equal(staged.success, false);
      assert.ok(staged.errors.length > 0);
    } finally {
      compiler.close();
    }
  });

  test.each([8, 16])(
    "lazily binds %i openings so missing path reads zero walls/solids and A/B/A touches only queried spaces",
    (openingCount): void => {
      const wallFrame = (x: number): IAutoMovieTransform => ({
        translation: { x, y: 0, z: 2 },
        rotation: { x: 0, y: 0.7071067811865475, z: 0, w: 0.7071067811865476 },
        scale: UNIT_SCALE,
      });
      const openings: IAutoMovieGeometryPartSpaceCompiled.IOpening[] = [];
      const fixed = new Map<string, readonly IAutoMovieEnvironmentCollisionShape[]>();
      const wallReadsBySpace: number[] = Array.from({ length: openingCount }, () => 0);

      for (let i: number = 0; i < openingCount; ++i) {
        const id: string = `r${i}`;
        const x: number = 4 + i * 12;
        openings.push({
          path: [id, ...SALOON],
          localPath: SALOON,
          spacePath: [id],
          worldFrame: wallFrame(x),
          mountWorldFrame: wallFrame(x),
          mount: "mount",
          wallThickness: 0.2,
          endpoints: [[id, "wing", "ground", "west"], [id, "wing", "ground", "east"]],
          cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
          basePassage: [[-0.45, 0.4], [0.45, 0.4], [0.45, 1.6], [-0.45, 1.6]],
          passageSite: "way",
          mountFrameInModel: IDENTITY_TRANSFORM,
          modelWorldFrame: wallFrame(x),
          controls: [],
          replaced: false,
          compiled: {
            solids: {},
            joints: { root: "root", links: [{ id: "root", parent: null }], joints: [] },
          } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOpening["compiled"],
        });
        const wallGeometry = { kind: "box" as const, halfExtents: { x: 0.08, y: 1, z: 0.6 } };
        const wallShape: IAutoMovieEnvironmentCollisionShape = {
          id: `wall-${i}`,
          entryId: id,
          partId: "wall",
          frame: { position: { x, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          bounds: { min: { x: x - 0.08, y: 0, z: 1.4 }, max: { x: x + 0.08, y: 2, z: 2.6 } },
          anchored: true,
          material: null,
          geometry: wallGeometry,
        };
        const spaceIdx: number = i;
        Object.defineProperty(wallShape, "geometry", {
          enumerable: true,
          get() {
            ++wallReadsBySpace[spaceIdx]!;
            return wallGeometry;
          },
        });
        fixed.set(JSON.stringify([id]), [wallShape]);
      }

      let restingReads: number = 0;
      const occurrences: IAutoMovieGeometryPartSpaceCompiled.IOccurrence[] = Array.from(
        { length: openingCount },
        (_, i) => {
          const box = { x: 0.1, y: 0.1, z: 0.1 };
          const solid: IAutoMoviePhysicalShape = {
            kind: "box",
            id: `rest-${i}`,
            material: "wood",
            halfExtents: box,
            transform: { position: { x: 4 + i * 12, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          };
          Object.defineProperty(solid, "halfExtents", {
            enumerable: true,
            get() {
              ++restingReads;
              return box;
            },
          });
          return {
            path: [`s${i}`],
            spacePath: [],
            activeStatic: true,
            replaced: false,
            worldFrame: IDENTITY_TRANSFORM,
            partFrame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            compiled: {
              solids: { root: [solid] },
            } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOccurrence["compiled"],
          };
        },
      );

      // 1. Construction binds path metadata only: zero wall or resting solid reads.
      const lookup = playedOpenings({ occurrences, openings }, [], fixed);
      assert.equal(lookup.paths.length, openingCount);
      assert.equal(restingReads, 0);
      assert.equal(wallReadsBySpace.reduce((a, b) => a + b, 0), 0);

      // 2. Missing path via measurePartClearance does zero wall/resting preparation and zero physics proof setup.
      using prepSelections = vi.spyOn(AutoMoviePhysicsClearancePreparing, "prepareSelections");
      using prepProof = vi.spyOn(AutoMoviePhysicsClearanceProof, "prepare");
      const rig = createBlockRig({
        id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
      });
      const source = SLIDING_COMPILATION.motion;
      const body = source.bodies[0]!;
      const block = { ...rig, links: [{ ...rig.links[0]!, id: body.rig.links[0]!.id }] };
      const motion = { ...source, bodies: [{ ...body, rig: { ...body.rig, rig: block } }] };
      const sharedIndex = new Map<string, number>([["block", 0]]);
      const ask = measurePartClearance(motion, lookup, sharedIndex);
      const missing = ask({ path: ["missing", "door"], bodies: ["block"], from: 0, to: 1, gap: 0.05 });
      assert.equal(missing.success, false);
      assert.equal(missing.errors[0]?.kind, "reference");
      assert.equal(restingReads, 0);
      assert.equal(wallReadsBySpace.reduce((a, b) => a + b, 0), 0);
      assert.equal(prepSelections.mock.calls.length, 0);
      assert.equal(prepProof.mock.calls.length, 0);

      // 3. Query opening A (r0): touches space r0 wall ONLY; all other (N-1) spaces stay untouched.
      const keyA = JSON.stringify(["r0", ...SALOON]);
      const resolvedA = lookup.get(keyA);
      assert.ok(resolvedA !== undefined && resolvedA.rests.length >= 1);
      const readsAfterA = restingReads;
      assert.ok(readsAfterA > 0);
      assert.ok(wallReadsBySpace[0]! > 0);
      for (let i: number = 1; i < openingCount; ++i)
        assert.equal(wallReadsBySpace[i], 0, `unrelated space r${i} wall touched`);

      // 4. Query opening B (r3): touches space r3 wall ONLY, reuses prepared resting bounds (0 new resting reads).
      const keyB = JSON.stringify(["r3", ...SALOON]);
      const resolvedB = lookup.get(keyB);
      assert.ok(resolvedB !== undefined && resolvedB.rests.length >= 1);
      assert.equal(restingReads, readsAfterA);
      assert.ok(wallReadsBySpace[3]! > 0);
      for (let i: number = 0; i < openingCount; ++i)
        if (i !== 0 && i !== 3)
          assert.equal(wallReadsBySpace[i], 0, `unrelated space r${i} wall touched after B`);

      // 5. Repeat opening A: cached entry, zero additional wall or resting reads.
      const wallA = wallReadsBySpace[0]!;
      assert.equal(lookup.get(keyA), resolvedA);
      assert.equal(wallReadsBySpace[0], wallA);
      assert.equal(restingReads, readsAfterA);

      // 6. Positive control: valid bare opening (no wall solids, no resting solids) preserves "missing" admission error.
      const bareLookup = playedOpenings({ occurrences: [], openings: [openings[0]!] }, [], new Map());
      const bareAsk = measurePartClearance(motion, bareLookup, sharedIndex);
      const bareResult = bareAsk({ path: ["r0", ...SALOON], bodies: ["block"], from: 0, to: 1, gap: 0.05 });
      assert.equal(bareResult.success, false);
      assert.equal(bareResult.errors[0]?.kind, "missing");
    },
  );

  test("#8711 stagePartScene snapshots replacement path bindings before first clearance so caller mutation cannot corrupt play", (): void => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
    const space = saloonRooms();
    const makeBodies = (doorPath: [string, ...string[]]): IAutoMovieStagingBody[] => [
      {
        id: "door",
        rig: { type: "reference", target: "part-model", id: "saloon" },
        replaces: { path: doorPath, iterations: [] },
        fixed: true,
      },
      {
        id: "crate",
        rig: { type: "reference", target: "part-model", id: "crate" },
        fixed: true,
        start: { in: { type: "world" }, place: { position: { x: 16, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      },
    ];
    const openDoorGroups = [
      {
        type: "group" as const,
        id: "open-door",
        statements: [
          { type: "instant" as const, id: "begin", at: { type: "second" as const, second: 0 } },
          { type: "instant" as const, id: "open", at: { type: "second" as const, second: 0.2 } },
          { type: "instant" as const, id: "done", at: { type: "second" as const, second: 1 } },
          {
            type: "keys" as const,
            id: "open-left",
            body: "door",
            pace: { type: "keyed" as const },
            keys: [
              { at: { type: "instant" as const, id: "begin" }, values: [{ of: "left", value: 90 }] },
              { at: { type: "instant" as const, id: "done" }, values: [{ of: "left", value: 90 }] },
            ],
          },
          {
            type: "keys" as const,
            id: "open-right",
            body: "door",
            pace: { type: "keyed" as const },
            keys: [
              { at: { type: "instant" as const, id: "begin" }, values: [{ of: "right", value: -90 }] },
              { at: { type: "instant" as const, id: "done" }, values: [{ of: "right", value: -90 }] },
            ],
          },
        ],
      },
    ];
    const query = { path: ["r1", ...SALOON] as const, bodies: ["crate"] as const, from: 0.2, to: 1, gap: 0.05 };

    // Control play queried before any mutation.
    const cleanPlay = compiler.parts.scene({
      space,
      bodies: makeBodies(["r1", ...SALOON]),
      body: "crate",
      seconds: 1,
      request: { ports: ["middle"], controls: [] },
      statements: openDoorGroups,
      bindings: [],
      attachments: [],
    });
    assert.ok(cleanPlay.success);
    const baseline = cleanPlay.value.clearance(query);
    assert.ok(baseline.success && baseline.value.type === "clear");
    cleanPlay.value.close();

    // Mutate caller's `bodies` array AND `replaces.path` AFTER staging but BEFORE first `clearance()`.
    const mutableDoorPath: [string, ...string[]] = ["r1", ...SALOON];
    const mutableBodies = makeBodies(mutableDoorPath);
    const mutatedPlay = compiler.parts.scene({
      space,
      bodies: mutableBodies,
      body: "crate",
      seconds: 1,
      request: { ports: ["middle"], controls: [] },
      statements: openDoorGroups,
      bindings: [],
      attachments: [],
    });
    assert.ok(mutatedPlay.success);
    mutableDoorPath[0] = "r0";
    mutableBodies.length = 0;
    try {
      const afterMutation = mutatedPlay.value.clearance(query);
      assert.deepEqual(afterMutation, baseline);
    } finally {
      mutatedPlay.value.close();
    }
  });
});
