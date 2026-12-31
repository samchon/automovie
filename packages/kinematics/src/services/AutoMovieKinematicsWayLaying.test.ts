import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { bindPasses } from "../internal/test/bindPasses";
import { layFirstWay } from "../internal/test/layFirstWay";
import { readStaged } from "../internal/test/readStaged";
import { ropeSpot } from "../internal/test/ropeSpot";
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

  test("lays a route over a hanging rope as the rope is under the load at each place", (): void => {
    const risen = (depth: number, from: number, to: number): number => ropeSpot(depth, to).y - ropeSpot(depth, from).y;
    const over = (depth: number, from: number, to: number): ReturnType<typeof layFirstWay> =>
      layFirstWay(stageRopeBridge({ depth, from: ropeSpot(depth, from).z, to: ropeSpot(depth, to).z }));

    // The rope has 1/125000 of the weight of the cart, which moves these heights by less than 1e-5 m. Under its
    // own weight alone it would hang 0.03 m deeper from the first point to the middle.
    for (const to of [2, 4, 7]) {
      const { rise, told } = over(0.2, 1, to);
      near(rise, risen(0.2, 1, to), 1e-5, `the rise up to ${to} m of rope`);
      // A rest says nothing of the motion, so that is told although every height is right.
      assert.deepEqual(told.map(({ kind }) => kind), ["undecided"]);
    }

    // Another rope gives other heights, and the first one gives its own again.
    const [first, deeper, again] = [over(0.2, 1, 4), over(0.4, 1, 4), over(0.2, 1, 4)];
    near(deeper!.rise, risen(0.4, 1, 4), 1e-5, "the rise on the deeper rope");
    assert.deepEqual(again!.way.laid, first!.way.laid);
  });

  test("lays a route between two points of a rope on the straight piece that bears the load there", (): void => {
    // On the middle of the fourth piece the cart bears with one half on each of its ends. With w for that half over the
    // level pull the rope then goes down by 9/8 w over 3 m and by 1/8 w over 1 m, and up by 7/8 w over 4 m.
    // The 0.0100063 m of slack between the holds give w = 0.0540141, so the cart is 0.18539 m below them and 0.500535 m
    // beside the middle. The ellipse of a load on a point would be 0.013 m deeper there, and the tolerance is 0.005 m.
    const [deep, beside] = [0.18539, 0.500535];
    for (const [from, to, rise] of [[-beside, 0, deep - 0.2], [0, beside, 0.2 - deep]] as const)
      near(layFirstWay(stageRopeBridge({ depth: 0.2, from, to })).rise, rise, 1e-4, `the rise from ${from} m`);

    // On a piece at a hold only the other end sinks, as deep as under the whole load. So its middle is half as deep.
    const hold: number = Math.sqrt(16 - 0.2 * 0.2);
    const first: ReturnType<typeof ropeSpot> = ropeSpot(0.2, 1);
    near(layFirstWay(stageRopeBridge({ depth: 0.2, from: (first.z - hold) / 2, to: first.z })).rise, first.y / 2, 1e-5, "the rise beside a hold");
  });

  test("lays a route over a rope as what the rope carries draws it down as well", (): void => {
    const { rise, told } = layFirstWay(stageRopeBridge({
      depth: 0.2, from: -2, to: ropeSpot(0.2, 6).z,
      cord: { carries: [{ part: "planks", points: [{ index: 6, weight: 1 }], mass: 100 }] },
    }));
    // With the cart 2 m from its hold and as heavy planks 2 m from the other one, the 4 m between them are level.
    const level: number = Math.sqrt(16 - 0.2 * 0.2) - 2;
    // On the planks the cart bears on the same point as they do. Without them both places would be equally high.
    near(rise, ropeSpot(0.2, 6).y + Math.sqrt(4 - level * level), 1e-5, "the rise from beside the planks onto them");
    assert.deepEqual(told.map(({ kind }) => kind), ["undecided"]);
  });

  test("tells where a route leaves a rope beside what stays open on it", (): void => {
    const { told } = layFirstWay(stageRopeBridge({ depth: 0.2, from: -5, to: 0 }));
    assert.deepEqual(told.map(({ kind }) => kind).sort(), ["missed", "undecided"]);
  });

  test("keeps the rise of a route that crosses a rope with a load of unknown mass", (): void => {
    const { rise, told } = layFirstWay(stageRopeBridge({ depth: 0.2, from: -3, to: 0, mass: null }));
    near(rise, 0, 1e-12, "the rise without heights");
    assert.deepEqual(told.map(({ kind }) => kind), ["missing", "uncalculated"]);
  });
});
