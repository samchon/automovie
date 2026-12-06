import type { IAutoMovieHumanJointCentres } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralAnkleDerive } from "./humanNeutralAnkleDerive";

const TOLERANCE: number = 1e-12;

describe("humanNeutralAnkleDerive", () => {
  test("turns the foot about the vertical from its bind heading to straight ahead", () => {
    // The foot points 45 degrees outward and down; its heading turns +45 degrees about +y.
    const turn = humanNeutralAnkleDerive(humanNeutralTurnBody([foot("leftFoot", [1, -1, 1])]), "left");
    const h: number = Math.PI / 8;
    near(turn, [0, Math.sin(h), 0, Math.cos(h)]);
    near(humanSkeletonMathRotate(turn, [Math.SQRT1_2, 0, Math.SQRT1_2]), [1, 0, 0]);
  });

  test("reads the side's own foot", () => {
    const body = humanNeutralTurnBody([foot("leftFoot", [1, 0, 0]), foot("rightFoot", [1, 0, -1])]);
    near(humanNeutralAnkleDerive(body, "left"), [0, 0, 0, 1]);
    near(humanSkeletonMathRotate(humanNeutralAnkleDerive(body, "right"), [Math.SQRT1_2, 0, -Math.SQRT1_2]), [1, 0, 0]);
  });

  test("keeps a foot without a heading, pointing plumb, at its bind", () => {
    assert.deepEqual(humanNeutralAnkleDerive(humanNeutralTurnBody([foot("leftFoot", [0, -1, 0])]), "left"), [0, 0, 0, 1]);
  });
});

function foot(bone: string, direction: [number, number, number]): IAutoMovieHumanJointCentres.IJoint {
  return {
    bone,
    parent: null,
    position: [0, 80, 100],
    toward: [direction[0] * 50, 80 + direction[1] * 50, 100 + direction[2] * 50],
    tip: null,
    radius: 30,
  };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
