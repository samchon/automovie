import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsWayLaying } from "./AutoMovieKinematicsWayLaying";

describe("AutoMovieKinematicsWayLaying.lay", (): void => {
  test("lays point and route paths and computes shapes across unrelated rigs, scales, and orientations", (): void => {
    const passes = bindPasses();
    const yaw = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: Math.PI / 4, z: 0 });

    for (const scale of [0.05, 1, 20]) {
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `craft-${scale}`,
        links: [{ id: "hull", mass: null, solids: [] }],
      };
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `way-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{
          id: "craft",
          rig,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: yaw } },
        }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "mid", bounds: [{ after: { type: "instant", id: "start" }, least: 1, most: 10 }] },
          { type: "instant", id: "end", bounds: [{ after: { type: "instant", id: "mid" }, least: 1, most: 10 }] },
          {
            type: "path",
            id: "leg-points",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } },
            course: {
              type: "points",
              frame: { type: "body", body: "craft" },
              in: { type: "world" },
              points: [
                { place: { x: 0, y: 0, z: 0 } },
                { place: { x: 4 * scale, y: 0, z: 2 * scale } },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "fastest", speed: 2 * scale, acceleration: 4 * scale },
          },
          {
            type: "path",
            id: "leg-route",
            during: { type: "interval", from: { type: "instant", id: "mid" }, to: { type: "instant", id: "end" } },
            course: {
              type: "route",
              frame: { type: "body", body: "craft" },
              in: { type: "world" },
              pieces: [
                { kind: "straight", length: 3 * scale },
                { kind: "turn", radius: 2 * scale, angle: 90 },
              ],
              attitude: { type: "free" },
            },
            pace: { type: "fastest", speed: 2 * scale, acceleration: 4 * scale },
          },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const ways = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes, staging, reads }));
      assert.equal(ways.length, 2);
      for (const way of ways) {
        assert.ok(way.laid !== null, "expected laid path shape");
        assert.ok(way.shortest !== null && way.shortest.duration > 0 && way.shortest.duration < Infinity);
      }
      // Because distance, speed, and acceleration all scale linearly with `scale`, shortest duration is scale-invariant!
      assert.ok(ways[0]!.shortest!.duration > 1 && ways[0]!.shortest!.duration < 5);
      assert.ok(ways[1]!.shortest!.duration > 1 && ways[1]!.shortest!.duration < 8);
    }
  });
});
