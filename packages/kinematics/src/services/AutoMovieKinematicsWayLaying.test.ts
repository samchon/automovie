import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { layFirstWay } from "../internal/test/layFirstWay";
import { readStaged } from "../internal/test/readStaged";
import { stageRopeBridge } from "../internal/test/stageRopeBridge";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { atMoment } from "../internal/test/trial/atMoment";
import { momentAt } from "../internal/test/trial/momentAt";
import { near } from "../internal/test/trial/near";
import { turnBy } from "../internal/test/trial/turnBy";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsWayLaying } from "./AutoMovieKinematicsWayLaying";

describe("AutoMovieKinematicsWayLaying.lay", (): void => {
  test("finds an attitude at the start of a spatial way and reports only an unpaired key", (): void => {
    for (const times of [[0, 3], [0, 0.2, 3]]) {
      const staging = acceptStaged(readStaged({
        ...stageSixLegged([
          momentAt("origin", 0),
          {
            type: "path", id: "rise", during: { type: "interval", from: atMoment("origin"), to: atMoment("origin", 3) },
            pace: { type: "eased" },
            course: {
              type: "points", frame: { type: "body", body: "walker" }, in: { type: "world" },
              points: [
                { at: atMoment("origin"), place: { x: 0, y: 0.4, z: 0 } },
                { at: atMoment("origin", 3), place: { x: 0, y: 1.4, z: 0 } },
              ],
              attitude: {
                type: "keyed",
                keys: times.map((second, index) => ({ at: atMoment("origin", second), rotation: turnBy("z", 30 * index) })),
              },
            },
          },
        ]),
        end: atMoment("origin", 3),
      }));
      const warnings: unknown[] = [];
      const passes: ReturnType<typeof bindPasses> = {
        ...bindPasses(), tell: ({ kind, segments }) => { warnings.push([kind, segments.at(-1)]); },
      };
      const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
      const ways = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes, staging, reads }));
      assert.deepEqual(warnings, times.length === 2 ? [] : [["missing", 1]]);
      assert.equal(ways[0]!.laid!.attitude!.times.length, times.length);
    }
  });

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

  test("skips start binding, path laying and timing on stagings without spatial paths and preserves edit/restore parity", (): void => {
    let layCalls: number = 0;
    let timeCalls: number = 0;
    let startCalls: number = 0;
    const basePasses = bindPasses();
    const countedPasses: ReturnType<typeof bindPasses> = {
      ...basePasses,
      startsOf: (...args) => {
        ++startCalls;
        return basePasses.startsOf!(...args);
      },
      layWay: (...args) => {
        ++layCalls;
        return basePasses.layWay(...args);
      },
      timeWay: (...args) => {
        ++timeCalls;
        return basePasses.timeWay(...args);
      },
    };
    const emptyStaging = acceptStaged(readStaged({
      ...stageSixLegged([momentAt("origin", 0)]),
      end: atMoment("origin", 2),
    }));
    const emptyReads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: emptyStaging }));
    const emptyWays = acceptStaged(AutoMovieKinematicsWayLaying.lay({
      passes: countedPasses,
      staging: emptyStaging,
      reads: emptyReads,
    }));
    assert.deepEqual(emptyWays, []);
    assert.deepEqual([startCalls, layCalls, timeCalls], [0, 0, 0]);

    // Edit/restore/fresh parity on a spatial path endpoint.
    const makeStaging = (topY: number) => acceptStaged(readStaged({
      ...stageSixLegged([
        momentAt("origin", 0),
        {
          type: "path",
          id: "rise",
          during: { type: "interval", from: atMoment("origin"), to: atMoment("origin", 3) },
          pace: { type: "fastest", speed: 2, acceleration: 4 },
          course: {
            type: "points",
            frame: { type: "body", body: "walker" },
            in: { type: "world" },
            points: [
              { place: { x: 0, y: 0.4, z: 0 } },
              { place: { x: 0, y: topY, z: 0 } },
            ],
            attitude: { type: "free" },
          },
        },
      ]),
      end: atMoment("origin", 3),
    }));
    const s1 = makeStaging(1.4);
    const r1 = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: s1 }));
    const w1 = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes: basePasses, staging: s1, reads: r1 }));
    const s2 = makeStaging(2.4);
    const r2 = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: s2 }));
    const w2 = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes: basePasses, staging: s2, reads: r2 }));
    assert.ok(w2[0]!.shortest!.duration > w1[0]!.shortest!.duration);
    const s1Restored = makeStaging(1.4);
    const r1Restored = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: s1Restored }));
    const w1Restored = acceptStaged(AutoMovieKinematicsWayLaying.lay({ passes: basePasses, staging: s1Restored, reads: r1Restored }));
    assert.deepEqual(w1Restored[0]!.shortest, w1[0]!.shortest);
    assert.deepEqual(w1Restored[0]!.laid, w1[0]!.laid);
  });

  test("reports uncalculated and keeps flat geometric height for routes over hanging rope decks", (): void => {
    for (const props of [
      { depth: 0.2, from: -3, to: 0 },
      { depth: 0.2, from: -5, to: 0 },
      { depth: 0.2, from: -3, to: 0, mass: null },
    ]) {
      const { rise, told } = layFirstWay(stageRopeBridge(props));
      near(rise, 0, 1e-12, "the rise without hanging-cord simulation");
      assert.deepEqual(told.map(({ kind }) => kind), ["uncalculated"]);
    }
  });
});
