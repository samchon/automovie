import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralForearm } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralForearmDerive } from "./humanNeutralForearmDerive";

const TOLERANCE: number = 1e-12;
const IDENTITY: AutoMovieQuaternionTuple = [0, 0, 0, 1];
const DOWN: AutoMovieVector3Tuple = [0, -1, 0];

describe("humanNeutralForearmDerive", () => {
  test("turns the hand's radial side to the front and splits the twist with the wrist", () => {
    // The radial side faces +z, a quarter turn from the front about the arm's line.
    const out: IAutoMovieHumanNeutralForearm.IOutput = humanNeutralForearmDerive(hand("left", [0, 0, 1]), "left", IDENTITY, IDENTITY, DOWN);
    near(humanSkeletonMathRotate(out.hand, [0, 0, 1]), [1, 0, 0]);
    // The forearm carries half of it.
    near(humanSkeletonMathRotate(out.lower, [0, 0, 1]), [Math.SQRT1_2, 0, Math.SQRT1_2]);
    near([out.pronation], [-90]);
  });

  test("signs the pronation by side, so mirrored hands read the same", () => {
    const left: IAutoMovieHumanNeutralForearm.IOutput = humanNeutralForearmDerive(hand("left", [0, 0, 1]), "left", IDENTITY, IDENTITY, DOWN);
    const right: IAutoMovieHumanNeutralForearm.IOutput = humanNeutralForearmDerive(hand("right", [0, 0, -1]), "right", IDENTITY, IDENTITY, DOWN);
    near([right.pronation], [left.pronation]);
    near(humanSkeletonMathRotate(right.hand, [0, 0, -1]), [1, 0, 0]);
  });

  test("measures the radial side already turned by the bent hand, ignoring its part along the arm", () => {
    // The hand's turn carries its radial side from -x to +x: no twist is left.
    const half: AutoMovieQuaternionTuple = [0, 1, 0, 0];
    const out: IAutoMovieHumanNeutralForearm.IOutput = humanNeutralForearmDerive(hand("left", [-1, 3, 0]), "left", IDENTITY, half, DOWN);
    near([out.pronation], [0]);
    near(out.hand, half);
    near(out.lower, IDENTITY);
  });
});

function hand(side: "left" | "right", radial: AutoMovieVector3Tuple) {
  const joint = (bone: string, position: AutoMovieVector3Tuple): IAutoMovieHumanJointCentres.IJoint => ({
    bone,
    parent: null,
    position,
    toward: [position[0], position[1] - 30, position[2]],
    tip: null,
    radius: 8,
  });
  return humanNeutralTurnBody([
    joint(`${side}LittleProximal`, [0, 700, 0]),
    joint(`${side}IndexProximal`, [radial[0] * 40, 700 + radial[1] * 40, radial[2] * 40]),
  ]);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
