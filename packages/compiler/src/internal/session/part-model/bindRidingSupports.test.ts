import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartSpace,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  bindRidingSupports,
  buildEnvironmentRidingPlaces,
  hasSpaceRide,
  resolveOccurrencePathForReplacement,
  resolveStagingRidingSupports,
} from "./bindRidingSupports";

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
});
