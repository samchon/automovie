import type { IAutoMovieRigJointBall, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { chainCurves } from "../curve-writing/chainCurves";
import { findCurveChange } from "../curve-writing/findCurveChange";
import { cubicBelowAdded } from "../frame-adding/cubicBelowAdded";
import { keepRange } from "../joint-keeping/keepRange";
import { keepSwing } from "../joint-keeping/keepSwing";
import { fitCurve } from "./fitCurve";
import { followSum } from "./followSum";
import { followTable } from "./followTable";
import { readKnot } from "./readKnot";

const scalar = (from: number, rate: number, end?: number): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(1, 2),
  coefficients: Float64Array.of(from, rate, 0, 0),
  ...(end === undefined ? {} : { terminal: Float64Array.of(end) }),
});
const at = (curve: IAutoMovieStagedCurve, time: number, side: "left" | "right" = "right") =>
  readKnot(curve, time, side).value[0]!;

describe("Holds before and after moving pieces", () => {
  for (const count of [8, 16]) {
    test(`changed end covers later releases after ${count} pieces`, () => {
      let reads = 0;
      const make = (rate: number): IAutoMovieStagedCurve => {
        const data = new Float64Array(4 * count);
        data[4 * count - 3] = rate;
        return {
          kind: "scalar", width: 1,
          times: Float64Array.from({ length: count + 1 }, (_, i) => i),
          get coefficients() { ++reads; return data; },
        };
      };
      const whole = { start: 0, end: count + 3 };
      const changed = findCurveChange(make(1), make(2), whole);
      assert.deepEqual(changed, { start: count - 1, end: whole.end });
      assert.ok(reads <= 8 * count + 8);
      assert.deepEqual(findCurveChange(scalar(2, -1), scalar(0, 1), whole), { start: 0, end: 2 });
      assert.deepEqual(findCurveChange(scalar(0, 1), scalar(0, 2), whole), { start: 1, end: whole.end });
    });

    test(`a follower honors the last step after ${count} rises without another interior fit`, () => {
      const source = { ...scalar(0, 10, 3), repeats: { count, rise: Float64Array.of(10) } };
      const stop = count + 1;
      const sum = followSum([source, scalar(1, 1)], [2, -1], 4);
      assert.equal(at(sum, stop, "left"), 2 * count * 10 + 2);
      assert.equal(at(sum, stop), 2 * (count * 10 - 7) + 2);
      const longer = { ...scalar(1, 0), times: Float64Array.of(1, stop + 1) };
      const extended = followSum([source, longer], [1, 1], 0);
      assert.equal(at(extended, stop + .5), count * 10 - 6);
    });
  }

  test("only a played coordinate holds beyond its knots, even after the last rise", () => {
    const source = { ...scalar(30, 10, 1), repeats: { count: 3, rise: Float64Array.of(10) } };
    for (const [time, value] of [[0, 30], [4, 21], [5, 21]] as const)
      assert.deepEqual(cubicBelowAdded(source, [source], time, "right", true), Float64Array.of(value, 0, 0, 0));
    assert.deepEqual(cubicBelowAdded(source, [source], 4, "left"), new Float64Array(4));
  });

  test("a sign choice at a quaternion seam includes the final step", () => {
    const attitude = (start: number, w: number): IAutoMovieStagedCurve => ({
      kind: "attitude", width: 4, times: Float64Array.of(start, start + 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, w, 0, 0, 0),
      terminal: Float64Array.of(.6, 0, 0, .8),
    });
    const last = attitude(1, -1);
    const chain = chainCurves([attitude(0, 1), last]);
    assert.equal(chain.terminal![0], -.6);
    assert.equal(chain.terminal![3], -.8);
    assert.equal(last.terminal![0], .6);
  });

  test("a table reads a held value on the right and on a longer interval", () => {
    const leader = scalar(0, 10, 3);
    const rows = Float64Array.of(0, 0, 10, 20);
    const table = followTable(leader, rows, .01);
    assert.equal(at(table, 2, "left"), 20);
    assert.equal(at(table, 2), 6);
    assert.equal(at(followTable(leader, rows, .01, { start: 1, end: 3 }), 2.5), 6);
    assert.equal(followTable(scalar(0, 10), rows, .01).terminal, undefined);
  });

  test("a scalar limit keeps a separate final step and limits only unread holds", () => {
    const before = scalar(0, 15, 3);
    assert.equal(at(keepRange(before, -10, 10, () => false, 0), 2), 3);
    const after = scalar(0, 5, 17);
    assert.equal(at(keepRange(after, -10, 10, () => false, 0), 2), 10);
    assert.equal(keepRange(after, -10, 10, () => true, 0), after);
    const repeated = { ...scalar(0, 2, 7), repeats: { count: 3, rise: Float64Array.of(2) } };
    assert.equal(at(keepRange(repeated, -10, 10, () => false, 0), 4), 10);
  });

  test("a swing projects the held pair in its own direction", () => {
    const freedom = { range: { least: -40, most: 40 }, rest: 0 };
    const ball: IAutoMovieRigJointBall = {
      type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 },
      x: freedom, y: freedom, twist: freedom,
    };
    for (const rate of [0, 50]) {
      const kept = keepSwing(ball, { x: freedom.range, y: freedom.range },
        [scalar(0, rate, 30), scalar(0, 0, 40)], () => false, .05, 1e-6, 1e-4);
      assert.ok(kept);
      assert.ok(Math.abs(at(kept[0], 2) - 24) < 1e-9);
      assert.ok(Math.abs(at(kept[1], 2) - 32) < 1e-9);
    }
  });

  test("fit reads the final right side only for leaders with a step", () => {
    for (const leader of [scalar(0, 10), scalar(0, 10, 3)]) {
      let outgoing = 0;
      const fit = fitCurve("scalar", (second, side) => {
        if (second === 2 && side === "right") ++outgoing;
        return readKnot(leader, second, side);
      }, [1, 2], .01, .0001, !!leader.terminal);
      assert.ok(typeof fit !== "string");
      assert.equal(at(fit, 2), at(leader, 2));
      assert.equal(outgoing, Number(!!leader.terminal));
    }
  });
});
