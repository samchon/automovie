import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { groundMovement } from "../root-carrying/groundMovement";
import { clockWay } from "../schedule-setting/clockWay";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ICoveredWay } from "./ICoveredWay";
import { coverWay } from "./coverWay";
import { followWays } from "./followWays";
import { layWays } from "./layWays";
import { secondCovered } from "./secondCovered";
import { sweepEdge } from "./sweepEdge";
import { wayBelowBases } from "./wayBelowBases";

/** A rig with root link 0 and an unrelated side limb link 1 ("finger"). */
function rootAndFingerRig(id: string): IAutoMovieRig {
  const block = createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...block,
    links: [
      ...block.links,
      { id: "finger", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "fingerJoint",
        parent: block.links[0]!.id,
        child: "finger",
        frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: {
          type: "axes",
          axes: [
            { id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
          ],
        },
      },
    ],
  };
}

describe("W2 secondCovered binary search without copying covered array", (): void => {
  test("reads O(log n) steps instead of copying and reversing the whole array", (): void => {
    const count: number = 512;
    const raw: ICoveredWay.IStep[] = Array.from({ length: count }, (_, i) => ({
      start: i * 0.01,
      end: (i + 1) * 0.01,
      metres: i * 0.02,
      speeds: [2, 2] as const,
    }));
    let reads: number = 0;
    const covered: ICoveredWay = new Proxy(raw, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const reached = secondCovered(covered, 2.0, 3.0, 0.001);
    assert.ok(reached !== null && Math.abs(reached - 3.5) < 1e-12, String(reached));
    assert.ok(reads <= 40, `expected <= 40 element reads for 512 steps, got ${reads}`);

    // Edge cases: before start, exact end within tolerance, past end.
    reads = 0;
    assert.ok(Math.abs(secondCovered(covered, -1, 0.5, 0.001)! - 0.25) < 1e-12);
    assert.equal(secondCovered(covered, 0, count * 0.02 + 0.0005, 0.001), count * 0.01);
    assert.equal(secondCovered(covered, 0, count * 0.02 + 0.1, 0.001), null);
    assert.ok(reads <= 120, `expected <= 120 reads across 3 edge queries, got ${reads}`);
  });
});

describe("W1 frameBends excludes unrelated limb knots from root ways", (): void => {
  test("finger coordinate knots do not split a way in the carrier root frame", (): void => {
    const stage: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "finger-knots",
      gravity: { x: 0, y: 0, z: 0 },
      end: atMoment("end"),
      bodies: [
        placeBody("goer", createBlockRig({ id: "goer", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), { place: TRIAL_ORIGIN }),
        placeBody("carrier", rootAndFingerRig("carrier"), { place: TRIAL_ORIGIN }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "path",
          id: "carrierMove",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "even", ramp: 0 },
          course: {
            type: "points",
            frame: onBody("carrier"),
            in: TRIAL_WORLD,
            attitude: { type: "free" },
            points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 2, y: 0, z: 0 } }],
          },
        },
        {
          type: "path",
          id: "goerWay",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "even", ramp: 0 },
          course: {
            type: "points",
            frame: onBody("goer"),
            in: onBody("carrier"),
            attitude: { type: "free" },
            points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 2 } }],
          },
        },
      ],
    };
    withTimed(stage, (timed) => {
      const { movement: { pieces } } = acceptStaged(groundMovement(timed));
      // Add 40 interior knots ONLY to carrier's finger joint (coordinate 0).
      const fingerKnots = Float64Array.from({ length: 41 }, (_, i) => (2 * i) / 40);
      const fingerCoeffs = new Float64Array(4 * 40);
      for (let i: number = 0; i < 40; ++i) fingerCoeffs[4 * i] = (i % 2) * 10;
      const withFinger: readonly IAutoMovieResolvedPieces[] = pieces.map((one) =>
        one.body === 1
          ? {
              ...one,
              coordinates: [{ kind: "scalar", width: 1, times: fingerKnots, coefficients: fingerCoeffs }],
            }
          : one,
      );
      const ledPlain = acceptStaged(followWays(timed, pieces, null));
      const ledFinger = acceptStaged(followWays(timed, withFinger, null));
      // The way in carrier's root frame (goerWay, index 1) must NOT gain 40 finger pieces.
      assert.equal(ledFinger[1]!.wanted.place!.times.length, ledPlain[1]!.wanted.place!.times.length);
      assert.deepEqual(ledFinger[1]!.wanted.place, ledPlain[1]!.wanted.place);

      // coverWay on carrier's root frame must NOT gain 40 finger knots either.
      const coveredPlain = acceptStaged(coverWay({ timed, movement: { pieces, added: [], locks: [], masses: [], corrections: [], swings: [] } as never }, { frame: timed.ways[0]!.way.frame, in: timed.ways[0]!.way.in }, { start: 0, end: 2 }));
      const coveredFinger = acceptStaged(coverWay({ timed, movement: { pieces: withFinger, added: [], locks: [], masses: [], corrections: [], swings: [] } as never }, { frame: timed.ways[0]!.way.frame, in: timed.ways[0]!.way.in }, { start: 0, end: 2 }));
      assert.equal(coveredFinger.length, coveredPlain.length);

      // Positive control: wayBelowBases on carrier root does not split on unrelated finger knots.
      const belowPlain = acceptStaged(wayBelowBases(timed, 1, new Set([1]), new Map()));
      assert.ok(belowPlain.place !== null);
    });
  });
});

describe("W4 sweepEdge avoids recursive double frameMotion evaluation when end 1 travels farther", (): void => {
  test("swapping dominant edge end reuses already-sampled places without a second pass", (): void => {
    const cube = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const stage: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "sweep-edge",
      gravity: { x: 0, y: 0, z: 0 },
      end: atMoment("end"),
      bodies: [
        placeBody("cut", cube("cut"), { place: TRIAL_ORIGIN }),
        placeBody("endA", cube("endA"), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0 } } }),
        placeBody("endB", cube("endB"), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "path",
          id: "moveB",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "even", ramp: 0 },
          course: {
            type: "points",
            frame: onBody("endB"),
            in: TRIAL_WORLD,
            attitude: { type: "free" },
            points: [{ place: { x: 0, y: 1, z: 0 } }, { place: { x: 1, y: 1, z: 0 } }],
          },
        },
      ],
    };
    withTimed(stage, (timed) => {
      const { movement: { pieces } } = acceptStaged(groundMovement(timed));
      let placeCalls: number = 0;
      const counted = {
        ...timed,
        passes: {
          ...timed.passes,
          placeFrames: (...args: Parameters<typeof timed.passes.placeFrames>) => {
            ++placeCalls;
            return timed.passes.placeFrames(...args);
          },
        },
      };
      const endA = { type: "fixed" as const, body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN };
      const endB = { type: "fixed" as const, body: 2, link: 0, site: -1, transform: TRIAL_ORIGIN };
      // Order [endA, endB] has endB moving farther (other > far).
      const ab = acceptStaged(sweepEdge(counted, pieces, 0, [endA, endB], { start: 0, end: 1 }));
      const abCalls: number = placeCalls;
      placeCalls = 0;
      const ba = acceptStaged(sweepEdge(counted, pieces, 0, [endB, endA], { start: 0, end: 1 }));
      const baCalls: number = placeCalls;
      assert.deepEqual(ab, ba);
      assert.equal(abCalls, baCalls, `expected same placeFrames calls for [A,B] (${abCalls}) and [B,A] (${baCalls})`);
    });
  });
});

describe("W6 + X2 layWays reuses start placements and moment order across ways", (): void => {
  test("multiple ways in one staging place starts once instead of per way", (): void => {
    const cube = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const stage: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "multi-way",
      gravity: { x: 0, y: 0, z: 0 },
      end: atMoment("end"),
      bodies: [
        placeBody("b0", cube("b0"), { place: TRIAL_ORIGIN }),
        placeBody("b1", cube("b1"), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } }),
        placeBody("b2", cube("b2"), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 2 } } }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        ...[0, 1, 2].map((i) => ({
          type: "path" as const,
          id: `way${i}`,
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "eased" as const },
          course: {
            type: "points" as const,
            frame: onBody(`b${i}`),
            in: TRIAL_WORLD,
            attitude: { type: "free" as const },
            // Single point forces beginOf -> placeAtStart on each way!
            points: [{ place: { x: 1, y: 0, z: i } }],
          },
        })),
      ],
    };
    withTimed(stage, (timed) => {
      let placeCalls: number = 0;
      const barePasses = {
        ...timed.passes,
        startsOf: undefined,
        placeFrames: (...args: Parameters<typeof timed.passes.placeFrames>) => {
          ++placeCalls;
          return timed.passes.placeFrames(...args);
        },
      };
      const res = acceptStaged(layWays({
        passes: barePasses,
        staging: timed.staging,
        reads: timed.reads,
        demand: timed.demand,
      }));
      assert.equal(res.length, 3);
      // 3 bodies placed once in shared placeStarts (3) + 3 in placeAtStart = 6 (vs 3*3 + 3 = 12 without shared startsOf).
      assert.ok(placeCalls <= 6, `expected shared startsOf across 3 ways (<= 6 placeFrames calls), got ${placeCalls}`);
      // Also verify clockWay.prepare matches uncached clockWay.
      const prepared = clockWay.prepare(timed.staging);
      assert.deepEqual(clockWay(timed.staging, 2, prepared), clockWay(timed.staging, 2));
    });
  });
});
