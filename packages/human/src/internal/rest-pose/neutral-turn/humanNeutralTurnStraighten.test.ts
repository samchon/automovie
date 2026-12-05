import type { AutoMovieQuaternionTuple, IAutoMovieHumanJointCentres } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnBody } from "./humanNeutralTurnBody";
import { humanNeutralTurnStraighten } from "./humanNeutralTurnStraighten";

const TOLERANCE: number = 1e-12;

describe("humanNeutralTurnStraighten", () => {
  test("adds the shortest turn that lays the bone's already-turned direction along the line", () => {
    const body = humanNeutralTurnBody([
      { bone: "shin", parent: null, position: [0, 0, 0], toward: [0, -2, 0], tip: null, radius: 1 } as IAutoMovieHumanJointCentres.IJoint,
    ]);
    const s: number = Math.SQRT1_2;
    // A previous quarter turn about +z takes down to +x; straighten it onto +z.
    const previous: AutoMovieQuaternionTuple = [0, 0, s, s];
    const q: AutoMovieQuaternionTuple = humanNeutralTurnStraighten(body, "shin", previous, [0, 0, 4]);
    near(humanSkeletonMathRotate(q, [0, -1, 0]), [0, 0, 1]);
    // With the line already met, the previous turn is kept.
    near(humanNeutralTurnStraighten(body, "shin", previous, [1, 0, 0]), previous);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
