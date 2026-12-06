import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanBearingTranslation } from "./prepareHumanBearingTranslation";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("prepareHumanBearingTranslation", () => {
  const root: IAutoMovieMotionHumanPreparedRoot = {
    type: "root",
    start: 0,
    end: 5,
    position: {
      times: [1, 3],
      width: 3,
      degree: 3,
      coefficients: [5, 2, 0.5, 0, 1, 0, 0, 0, 4, -1, 0, 0],
    },
    rotation: {
      times: [0],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0, 1],
    },
  };

  test("reads a quadratic root cell with its origin on the film clock", () => {
    const window = { start: 1.5, end: 2.5 };
    assert.deepEqual(prepareHumanBearingTranslation([root], window, 10), {
      cells: [{
        origin: 11,
        linear: { x: 2, y: 0, z: -1 },
        quadratic: { x: 0.5, y: 0, z: 0 },
      }],
    });
    assert.deepEqual(
      prepareHumanBearingTranslation([root], { start: 3, end: 4 }, 10),
      { cells: [{ origin: 0, linear: ZERO, quadratic: ZERO }] },
    );
    assert.equal(
      prepareHumanBearingTranslation([root], { start: 0.5, end: 2 }, 10),
      undefined,
    );
  });

  test("refuses layered roots, changing attitude and active cells with cubic motion", () => {
    const window = { start: 1.5, end: 2.5 };
    const turning: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 5],
      width: 4,
      degree: 1,
      coefficients: [0, 0, 0, 1, 0, 0],
      origins: [0, 0, 0, 1],
    };
    const cubic: IAutoMovieMotionHumanPreparedCurve = {
      ...root.position,
      coefficients: [5, 2, 0.5, 1, 1, 0, 0, 0, 4, -1, 0, 0],
    };
    assert.equal(prepareHumanBearingTranslation([root, root], window, 10), undefined);
    assert.equal(prepareHumanBearingTranslation([{ ...root, blend: "add" }], window, 10), undefined);
    assert.equal(prepareHumanBearingTranslation([{ ...root, rotation: turning }], window, 10), undefined);
    assert.equal(prepareHumanBearingTranslation([{ ...root, position: cubic }], window, 10), undefined);
  });

  test("requires a fixed direct replacement for each joint already present in the pose", () => {
    const pose: IAutoMoviePose = {
      skeleton: "test-rig",
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: 30, abduction: null, twist: null }],
    };
    const joint: IAutoMovieMotionHumanPreparedJoint = {
      type: "joint",
      start: 0,
      end: 5,
      bone: "leftLowerArm",
      blend: "replace",
      angles: { times: [0], width: 3, degree: 0, coefficients: [30, 0, 0] },
    };
    const window = { start: 1.5, end: 2.5 };

    assert.equal(prepareHumanBearingTranslation([root], window, 10, pose), undefined);
    assert.equal(prepareHumanBearingTranslation([root, { ...joint, transition: true }], window, 10, pose), undefined);
    assert.deepEqual(prepareHumanBearingTranslation([root, joint], window, 10, pose), {
      cells: [{ origin: 11, linear: { x: 2, y: 0, z: -1 }, quadratic: { x: 0.5, y: 0, z: 0 } }],
    });
  });

  test("preserves the opening positions and moving coefficients of consecutive minimum-jerk cells", () => {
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
    assert.deepEqual(
      prepareHumanBearingTranslation([{ ...root, position }], { start: 1.5, end: 3 }, 10),
      { cells: [
        {
          origin: 11, linear: ZERO, quadratic: ZERO,
          minimumJerk: {
            end: 12, position: { x: 5, y: 2, z: 0 },
            terms: [{ x: 10, y: 0, z: 0 }, { x: -15, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }],
          },
        },
        {
          origin: 12, linear: ZERO, quadratic: ZERO,
          minimumJerk: {
            end: 13, position: { x: 6, y: 2, z: 0 },
            terms: [{ x: -10, y: 0, z: 0 }, { x: 15, y: 0, z: 0 }, { x: -6, y: 0, z: 0 }],
          },
        },
      ] },
    );
  });
});
