import type { IAutoMovieResolvedPose, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LASTING } from "../test/LASTING";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { rankRates } from "./rankRates";
import { rateRows } from "./rateRows";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";

describe("rateRows missed-row exclusion", (): void => {
  test("omits missed rows whose projected slope vanishes near a constrained minimum instead of exploding rankRates", (): void => {
    const rig: IAutoMovieRig = drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]);
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({ id: "tip", of: { type: "body", body: "arm", frame: "tip" }, hold: { z: 0 } })],
    });
    const base = askPose(stated);
    const problem: IPoseProblem = {
      ...stateProblem(base),
      ranks: [
        { phase: 1, rank: 10 },
        { phase: 3, rank: 0 },
      ],
    };
    const state: Omit<IPoseState, "scene"> = {
      pose: base.near,
      rows: [
        [
          {
            statement: -1,
            part: null,
            pair: -1,
            limit: null,
            value: 0,
            unit: "m",
            tolerance: 0.001,
            change: Float64Array.of(1, 0),
            along: null,
            lower: 0,
            upper: 0,
            rate: 0,
            drift: 0,
            weight: 1,
          },
        ],
        [
          {
            statement: -1,
            part: null,
            pair: -1,
            limit: null,
            value: 0,
            unit: "m",
            tolerance: 0.001,
            // Missed equality (|rowError| = 10 > 1) with tiny 1e-4 projected slope in the nullspace {r0 = 0}
            // and nonzero drift = 1: keeping this row in rankRates divides drift by 1e-4 -> r1 = -10,000 rad/s!
            change: Float64Array.of(1, 1e-4),
            along: null,
            lower: 10,
            upper: 10,
            rate: 0,
            drift: 1,
            weight: 1,
          },
        ],
      ],
      misses: [
        { most: 0, sum: 0 },
        { most: 10, sum: 100 },
      ],
      departure: Float64Array.of(0, 0),
      ease: {
        bends: Float64Array.of(1, 1),
        weights: Float64Array.of(1, 1),
        offsets: Float64Array.of(0, 0),
        cost: 0,
      },
      box: {
        least: Float64Array.of(-1, -1),
        most: Float64Array.of(1, 1),
        limits: [null, null, null, null],
        lines: [],
        dents: [],
      },
      findings: [],
    };
    const hold: IPoseHold = {
      rows: [],
      pressed: new Int8Array(2),
      atLeast: new Uint8Array(2),
      atMost: new Uint8Array(2),
    };
    const asked = rateRows(problem, state, hold, []);
    assert.equal(asked[1]!.length, 1, "met higher-rank equality row must be kept");
    assert.equal(asked[2]!.length, 0, "missed lower-rank row (|rowError| = 10 > 1) must be excluded");
    const rated = rankRates(asked, Float64Array.of(1, 1), Float64Array.of(0, 0));
    assert.equal(rated.success, true);
    assert.ok(Math.abs(rated.value.step[1]!) < 1e-9, `expected 0 rate on free coordinate, got ${rated.value.step[1]}`);
  });

  test("a missed lower-rank bend or wish row does not explode joint rates when higher ranks drift", (): void => {
    // Two-link arm whose elbow bend direction conflicts with a higher-rank target + joint range limit:
    // the bend row is missed (|rowError| > 1) near a constrained minimum where its projected slope
    // in the higher-rank nullspace is tiny. Moving the target must NOT divide drift by that tiny slope.
    const rig: IAutoMovieRig = drawChain(
      "arm",
      [
        { length: 0.5, freedom: { range: { least: -150, most: 150 } } },
        { length: 0.5, freedom: { range: { least: 0, most: 150 } } },
        { length: 0.4, freedom: { range: { least: -150, most: 150 } } },
      ],
      {
        ends: [
          {
            id: "reach",
            from: "base",
            site: "tip",
            rest: { position: { x: 0, y: 1.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            // Bend wants joint-2 toward -Z, while joint-2's range [0, 150] forces it toward +Z.
            bend: { type: "toward", joint: "joint-2", direction: { x: 0, y: 0, z: -1 } },
          },
        ],
      },
    );
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [
        wishFrame({
          id: "tip",
          of: { type: "body", body: "arm", frame: "tip" },
          hold: { y: 1.1, z: 0.2 },
          rank: 10,
          when: LASTING,
        }),
        wishFrame({
          id: "impossible-tip-x",
          of: { type: "body", body: "arm", frame: "tip" },
          hold: { z: 1.9 },
          rank: 20,
          when: LASTING,
        }),
      ],
    });
    const base = askPose(stated);
    const near: IAutoMovieResolvedPose = {
      bodies: base.near.bodies.map((one) => ({
        ...one,
        values: Float64Array.of(5, 35, -10),
        velocity: { linear: { x: 0, y: 0, z: 0.1 }, angular: { x: 0, y: 0, z: 0 } },
        rates: Float64Array.of(0, 0, 0),
      })),
    };
    const res = solvePose({ ...base, near, habits: Int32Array.of(0, 1, 2), rounds: 40 });
    assert.equal(res.success, true);
    const rates = res.value.pose.bodies[0]!.rates!;
    assert.ok(rates !== null);
    const maxRate: number = Math.max(...Array.from(rates, (r) => Math.abs(r)));
    assert.ok(
      maxRate < 60,
      `missed lower-rank row must not explode joint rates (got maxRate=${maxRate.toFixed(1)} deg/s)`,
    );
  });
});
