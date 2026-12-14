import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";


import { HUMAN_GROUP_FIXED_TRANSLATION_CELL } from "./HUMAN_GROUP_FIXED_TRANSLATION_CELL";
import { prepareHumanGroupCurveCells } from "./prepareHumanGroupCurveCells";

/**
 * Two linear cells on keys 0, 1 and 2: each axis's coefficients are the
 * constant term then the slope, axis after axis, cell after cell.
 */
const CURVE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 1, 2],
  width: 3,
  degree: 1,
  coefficients: [
    0, 1, 0, 0, 2, -1,
    1, 0.5, 0, 2, 1, 0,
  ],
};

/** Two cubic cells on keys 1, 3 and 4, four coefficients per axis. */
const CUBIC: IAutoMovieMotionHumanPreparedCurve = {
  times: [1, 3, 4],
  width: 3,
  degree: 3,
  coefficients: [
    1, 2, 1, 0, 4, -2, 0, 0, 0, 0, 0, 0,
    9, 6, 0, 0, 0, -2, 0, 0, 0, 1, 0, 0,
  ],
};

describe("prepareHumanGroupCurveCells", () => {
  test("hands out each cell's origin and per-axis coefficients", () => {
    const { keys, cell } = prepareHumanGroupCurveCells(CURVE);
    assert.equal(keys, CURVE.times);
    assert.deepEqual(cell(0.5), { origin: 0, axes: [[0, 1], [0, 0], [2, -1]] });
    assert.deepEqual(cell(1.5), { origin: 1, axes: [[1, 0.5], [0, 2], [1, 0]] });
  });

  test("gives a shared key to the later cell", () => {
    assert.equal(prepareHumanGroupCurveCells(CURVE).cell(1).origin, 1);
    assert.equal(prepareHumanGroupCurveCells(CURVE).cell(0).origin, 0);
  });

  test("reads no translation before the first key or from the last key on", () => {
    const { cell } = prepareHumanGroupCurveCells(CURVE);
    assert.equal(cell(-0.25), HUMAN_GROUP_FIXED_TRANSLATION_CELL);
    assert.equal(cell(2), HUMAN_GROUP_FIXED_TRANSLATION_CELL);
    assert.equal(cell(3), HUMAN_GROUP_FIXED_TRANSLATION_CELL);
  });

  test("owns interior keys on the opening cell and holds outside the sampled window", () => {
    const prepared = prepareHumanGroupCurveCells(CUBIC);
    assert.deepEqual(prepared.keys, [1, 3, 4]);
    assert.deepEqual(prepared.cell(3), {
      origin: 3,
      axes: [
        [9, 6, 0, 0],
        [0, -2, 0, 0],
        [0, 1, 0, 0],
      ],
    });
    assert.deepEqual(prepared.cell(1), {
      origin: 1,
      axes: [
        [1, 2, 1, 0],
        [4, -2, 0, 0],
        [0, 0, 0, 0],
      ],
    });
    assert.deepEqual(prepared.cell(0.5).axes, [[], [], []]);
    assert.deepEqual(prepared.cell(4).axes, [[], [], []]);
  });
});
