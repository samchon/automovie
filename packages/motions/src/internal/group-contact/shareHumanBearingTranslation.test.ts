import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { shareHumanBearingTranslation } from "./shareHumanBearingTranslation";

type ITranslation = IAutoMovieMotionHumanPreparedPosture.IRigidTranslation;
type ICell = IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell;

describe("shareHumanBearingTranslation", () => {
  test("recognizes a quadratic re-based to a different film second", () => {
    // 2(t - 1)^2 + 3(t - 1) and 2(t - 2)^2 + 7(t - 2) differ by a constant.
    const first: ITranslation = { cells: [quadratic(1, 3, 2)] };
    assert.equal(shareHumanBearingTranslation(first, { cells: [quadratic(2, 7, 2)] }), true);
    assert.equal(shareHumanBearingTranslation(first, { cells: [quadratic(2, 7 + 2 ** -50, 2)] }), false);
    assert.equal(shareHumanBearingTranslation(first, { cells: [quadratic(2, 7, 1)] }), false);
  });

  test("requires actual movement and a compatible translation for both carriers", () => {
    const resting: ITranslation = { cells: [quadratic(0, 0, 0)] };
    const moving: ITranslation = { cells: [quadratic(0, 1, 0)] };
    assert.equal(shareHumanBearingTranslation(resting, resting), false);
    assert.equal(shareHumanBearingTranslation(moving, undefined), false);
    assert.equal(shareHumanBearingTranslation(moving, { cells: [quadratic(3, 1, 0)] }), true);
  });

  test("requires minimum-jerk cells to preserve the same separation across their seam", () => {
    const first: ITranslation = { cells: [minimumJerk(0, 0), minimumJerk(1, 1)] };
    const shifted: ITranslation = { cells: [minimumJerk(0, 2), minimumJerk(1, 3)] };
    const shiftedAtSeam: ITranslation = {
      cells: [minimumJerk(0, 2), minimumJerk(1, 3 + 2 ** -51)],
    };
    assert.equal(shareHumanBearingTranslation(first, shifted), true);
    assert.equal(shareHumanBearingTranslation(first, shiftedAtSeam), false);
    assert.equal(shareHumanBearingTranslation(first, { cells: [shifted.cells[0]] }), false);
  });
});

function alongX(x: number): IAutoMovieVector3 {
  return { x, y: 0, z: 0 };
}

function quadratic(origin: number, linear: number, square: number): ICell {
  return { origin, linear: alongX(linear), quadratic: alongX(square) };
}

function minimumJerk(origin: number, position: number): ICell {
  return {
    ...quadratic(origin, 0, 0),
    minimumJerk: {
      end: origin + 1,
      position: alongX(position),
      terms: [alongX(10), alongX(-15), alongX(6)],
    },
  };
}
