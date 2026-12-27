import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { ITrack } from "./ITrack";
import { layTrack } from "./layTrack";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { writeSum } from "./writeSum";

const step = prepareUnitStep(0.5);

/** One target each second. Count the unit steps placed for the columns of each solve. */
function turn(values: readonly number[], overlap: number) {
  let columns: number = 0;
  const track: ITrack = {
    name: "hinge", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0), over: [], tolerance: 1e-3,
    targets: values.map((value, number) => ({
      number, second: number + 1, value: Float64Array.of(value), rate: null,
      time: {
        begin: Math.max(0, number - overlap), peak: step.peak, share: null, stop: null,
        get least(): number {
          ++columns;
          return step.low;
        },
      },
      step, through: [], bows: false, beside: [],
    })),
  };
  const findings: StagedFinding[] = [];
  const { curve, turns } = layTrack(track, new Set(), findings);
  assert.deepEqual(findings, []);
  assert.ok(curve);
  return { curve, turns, columns };
}

test("two successive steps at rest need one set of columns", (): void => {
  const { curve, turns, columns } = turn([1, 2], 0);
  assert.deepEqual(turns, []);
  const anchors = [0, 1, 2].map((second) => ({ second, value: Float64Array.of(second) }));
  const terms = [0, 1].map((begin) => placeStep(step, begin, 1, 1, Float64Array.of(1)));
  assert.deepEqual(curve, writeSum("scalar", anchors, terms, null));
  assert.equal(columns, 2);
});

test("an overlapping reversal still adjusts its shares after the first solve", (): void => {
  const { curve, turns, columns } = turn([1, 0], 0.2);
  assert.deepEqual(turns, [0]);
  assert.ok(Math.abs(evaluateStagedCurve(curve, 1, 0)[0]! - 1) < 1e-12);
  assert.ok(Math.abs(evaluateStagedCurve(curve, 2, 0)[0]!) < 1e-12);
  assert.equal(columns, 4);
});

test("the fourth and fifth targets can still affect a hinge before a cut at 1.5 s", (): void => {
  const before = (count: number, overlap: number): readonly number[] => {
    const { curve } = turn([10, 20, 30, 40, 50].slice(0, count), overlap);
    return [0.5, 1, 1.5].map((second) => evaluateStagedCurve(curve, second, 0)[0]!);
  };
  assert.deepEqual(before(3, 0), before(5, 0));
  assert.notDeepEqual(before(3, 0.2), before(5, 0.2));
});
