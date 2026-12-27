import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { holdPose } from "./holdPose";
import { rateOfPose } from "./rateOfPose";
import { readState } from "./readState";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";

const zero = { x: 0, y: 0, z: 0 };

test("an explicit rate holds just its own coordinate even when another key shares the moment", () => {
  const rig = drawChain("table", [{ ...zero, x: 1 }, { ...zero, y: 1 }].map((direction) => ({
    length: 0, motion: { type: "axes", axes: [{
      id: "travel", motion: "slide", direction, range: { least: -2, most: 2 }, rest: 0,
    }] },
  })));
  for (const rate of [0, 0.5]) for (const reverse of [false, true]) for (const split of [false, true]) {
    const values = [{ of: "joint-1", value: 0, rate }, { of: "joint-2", value: 0 }];
    if (reverse) values.reverse();
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: (split ? values.map((value) => [value]) : [values]).map((group, i) => ({
        type: "keys", id: `keys${i}`, body: "table", rank: 0, pace: { type: "eased", peak: 0.5 },
        keys: [
          { at: atMoment("start"), values: group },
          { at: atMoment("last"), values: group.map(({ of }) => ({ of, value: 1 })) },
        ],
      })),
    });
    const near = { bodies: stated.pose.bodies.map((body) => ({
      ...body, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(1, 1),
    })) };
    const problem = stateProblem(askPose(stated, { near }));
    const state = readState(problem, near);
    const hold = holdPose(problem, state);
    for (const rests of [false, true]) {
      const result = rateOfPose(problem, state, hold, rests);
      assert.ok(result.settled);
      const actual = result.pose.bodies[0]!.rates!;
      assert.ok(Math.abs(actual[0]! - rate) < 1e-9 && Math.abs(actual[1]! - 1) < 1e-9, actual.join());
      assert.deepEqual(result.freeRates, Int32Array.of(1));
    }
    assert.deepEqual(acceptStaged(solvePose(problem.props)).freeRates, Int32Array.of(1));
  }
});

test("a tendon takes the tangent on the occupied side and a common rate keeps both", () => {
  for (const sum of [false, true]) {
    const rig = drawChain("arm", [{ length: 1 }, { length: 1 }], {
      couplings: [sum ? {
        type: "sum", id: "gear", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { of: "joint-1" }, factor: -1, table: {
            rows: [{ at: -170, value: -85 }, { at: 0, value: 0 }, { at: 170, value: 34 }],
          } },
          { coordinate: { of: "joint-2" }, factor: 1 },
        ],
      } : {
        type: "table", id: "tendon", leader: { of: "joint-1" }, follower: { of: "joint-2" },
        rows: [{ leader: -170, follower: -85 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }],
      }],
    });
    for (const rate of [-10, 10]) for (const side of ["left", "right"] as const) {
      const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
      const near = { bodies: stated.pose.bodies.map((body) => ({
        ...body, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(rate, 0),
      })) };
      const expected = rate * ((rate > 0) === (side === "right") ? 0.2 : 0.5);
      const limited = acceptStaged(solvePose(askPose(stated, {
        near, side, rates: { least: Float64Array.of(rate, -Infinity), most: Float64Array.of(rate, Infinity) },
      })));
      const actual = limited.pose.bodies[0]!.rates!;
      assert.ok(Math.abs(actual[0]! - rate) < 1e-8 && Math.abs(actual[1]! - expected) < 1e-8, actual.join());
      const known = acceptStaged(solvePose(askPose(stated, {
        near, side, part: { statements: new Int32Array(), after: new Int32Array(),
          unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(1) }] },
      })));
      assert.ok(Math.abs(known.pose.bodies[0]!.rates![1]! - expected) < 1e-8);
      const passing = acceptStaged(solvePose(askPose(stated, { near, side, passing: Int32Array.of(0) })));
      assert.ok(passing.eased);
      assert.ok(passing.pose.bodies[0]!.rates!.every((v) => Math.abs(v) < 1e-8));
      assert.equal(passing.freeRates, undefined);
    }
  }
});

test("a passing neighbour cannot reverse an arrival and a saturated share may stay behind", () => {
  const end = { length: 1, freedom: { range: { least: -90, most: 0 } } };
  const stated = stateBodies({ bodies: [
    { rig: drawChain("arriving", [end]), fixed: true },
    { rig: drawChain("passing", [end]), fixed: true },
    { rig: drawChain("divided", [{ length: 1 }, end], {
      shares: [{ id: "both", parts: ["joint-1", "joint-2"].map((of) => ({ coordinate: { of }, share: 0.5 })) }],
    }), fixed: true },
  ], statements: [] });
  const near = { bodies: stated.pose.bodies.map((body) => ({
    ...body, velocity: { linear: zero, angular: zero },
    rates: body.body === 2 ? Float64Array.of(10, 0) : Float64Array.of(10),
  })) };
  for (const side of ["left", "right"] as const) {
    const problem = stateProblem(askPose(stated, { near, side, passing: Int32Array.of(1) }));
    const state = readState(problem, near);
    const hold = holdPose(problem, state);
    for (const rests of [true, false]) {
      const { pose } = rateOfPose(problem, state, hold, rests);
      const values = pose.bodies.flatMap((body) => [...body.rates!]);
      const expected = side === "left" ? [10, 0, 5, 5] : [0, 0, 10, 0];
      assert.ok(values.every((v, i) => Math.abs(v - expected[i]!) < 1e-8), values.join());
    }
  }
});
