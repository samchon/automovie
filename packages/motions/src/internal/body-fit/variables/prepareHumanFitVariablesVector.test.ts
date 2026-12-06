import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitVariablesVector } from "./prepareHumanFitVariablesVector";

describe("prepareHumanFitVariablesVector", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0.25, y: 0.9, z: -1.5 },
    yaw: 30,
    pitch: -4,
    roll: 2,
    joints: { leftUpperLeg: [10, -5, 3] },
    limbs: {},
  };

  test("reads a place, a heading and a joint angle in variable order", () => {
    const read = prepareHumanFitVariablesVector([
      { kind: "angle", bone: "leftUpperLeg", axis: 1 },
      { kind: "place", axis: "z" },
      { kind: "heading", axis: "yaw" },
      { kind: "place", axis: "x" },
    ]);
    assert.deepEqual(Array.from(read(posture)), [-5, -1.5, 30, 0.25]);
  });

  test("reads an unwritten joint as nought", () => {
    const read = prepareHumanFitVariablesVector([
      { kind: "angle", bone: "rightLowerArm", axis: 0 },
    ]);
    assert.deepEqual(Array.from(read(posture)), [0]);
  });

  test("reads an empty variable set as an empty vector", () => {
    assert.equal(prepareHumanFitVariablesVector([])(posture).length, 0);
  });
});
