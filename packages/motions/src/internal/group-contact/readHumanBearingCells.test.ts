import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanBearingCells } from "./readHumanBearingCells";

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("readHumanBearingCells", () => {
  const quadratic: IAutoMovieMotionHumanPreparedCurve = {
    times: [1, 3],
    width: 3,
    degree: 3,
    coefficients: [5, 2, 0.5, 0, 1, 0, 0, 0, 4, -1, 0, 0],
  };

  test("reads a quadratic cell's rate terms with its origin on the film clock", () => {
    assert.deepEqual(readHumanBearingCells(quadratic, { start: 1.5, end: 2.5 }, 10), {
      cells: [{
        origin: 11,
        linear: { x: 2, y: 0, z: -1 },
        quadratic: { x: 0.5, y: 0, z: 0 },
      }],
    });
  });

  test("reads one still cell for a held key or a window clear of the keys", () => {
    const still: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation = {
      cells: [{ origin: 0, linear: STILL, quadratic: STILL }],
    };
    assert.deepEqual(
      readHumanBearingCells({ times: [2], width: 3, degree: 0, coefficients: [1, 2, 3] }, { start: 0, end: 4 }, 10),
      still,
    );
    assert.deepEqual(readHumanBearingCells(quadratic, { start: 0, end: 1 }, 10), still);
    assert.deepEqual(readHumanBearingCells(quadratic, { start: 3, end: 4 }, 10), still);
  });

  test("refuses a window straddling a key end, cubic motion, or several smooth cells", () => {
    assert.equal(readHumanBearingCells(quadratic, { start: 0.5, end: 2 }, 10), undefined);
    assert.equal(readHumanBearingCells(quadratic, { start: 2, end: 3.5 }, 10), undefined);
    assert.equal(
      readHumanBearingCells(
        { ...quadratic, coefficients: [5, 2, 0.5, 1, 1, 0, 0, 0, 4, -1, 0, 0] },
        { start: 1.5, end: 2.5 },
        10,
      ),
      undefined,
    );
    assert.equal(
      readHumanBearingCells(
        { times: [0, 1, 2], width: 3, degree: 3, coefficients: new Array(24).fill(0) },
        { start: 0.5, end: 1.5 },
        10,
      ),
      undefined,
    );
  });

  describe("minimum-jerk", () => {
    const position: IAutoMovieMotionHumanPreparedCurve = {
      times: [1, 2, 3],
      width: 3,
      degree: 5,
      minimumJerk: true,
      coefficients: [
        5, 0, 0, 10, -15, 6, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        6, 0, 0, -10, 15, -6, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ],
    };

    test("reads each overlapped cell's opening position, stop and moving terms", () => {
      assert.deepEqual(readHumanBearingCells(position, { start: 1.5, end: 3 }, 10), {
        cells: [
          {
            origin: 11, linear: STILL, quadratic: STILL,
            minimumJerk: {
              end: 12, position: { x: 5, y: 2, z: 0 },
              terms: [{ x: 10, y: 0, z: 0 }, { x: -15, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }],
            },
          },
          {
            origin: 12, linear: STILL, quadratic: STILL,
            minimumJerk: {
              end: 13, position: { x: 6, y: 2, z: 0 },
              terms: [{ x: -10, y: 0, z: 0 }, { x: 15, y: 0, z: 0 }, { x: -6, y: 0, z: 0 }],
            },
          },
        ],
      });
    });

    test("starts at the cell holding the window's start", () => {
      const read: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined =
        readHumanBearingCells(position, { start: 2.25, end: 2.75 }, 0);
      assert.equal(read?.cells.length, 1);
      assert.equal(read?.cells[0].origin, 2);
    });

    test("refuses a cell that leaves its stop with a velocity", () => {
      const coefficients: number[] = [...position.coefficients];
      coefficients[1] = 1;
      assert.equal(
        readHumanBearingCells({ ...position, coefficients }, { start: 1.5, end: 3 }, 10),
        undefined,
      );
    });
  });
});
