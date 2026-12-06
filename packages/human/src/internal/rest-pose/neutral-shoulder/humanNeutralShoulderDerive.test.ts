import type { AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralBody, IAutoMovieHumanNeutralShoulder } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralShoulderDerive } from "./humanNeutralShoulderDerive";

const TOLERANCE: number = 1e-12;

describe("humanNeutralShoulderDerive", () => {
  test("hangs a straight arm plumb, keeping its twist, when nothing beside it is touched", () => {
    const out: IAutoMovieHumanNeutralShoulder.IOutput = humanNeutralShoulderDerive(arm("left", [0, -100, 0]), [], "left");
    assert.equal(out.resting, 0);
    near(out.down, [0, -1, 0]);
    near(humanSkeletonMathRotate(out.turn, [0, -1, 0]), [0, -1, 0]);
    near(humanSkeletonMathRotate(out.turn, [1, 0, 0]), [1, 0, 0]);
  });

  test("abducts the arm until the forearm's radius clears the trunk and the leg beside it", () => {
    // The shoulder 200 mm out, the elbow 300 mm and the wrist 550 mm below it, the forearm 40 mm thick.
    // Skin 180 mm out at 400 mm down asks (180 + 40 - 200) / 400 = 0.05 of the arm's sine; skin
    // 170 mm out at 500 mm asks 0.02. Skin beside the upper arm, past the hand, on the other leg or
    // the arm is not read.
    const rings: IAutoMovieHumanChainRings[] = [
      skin("trunk", [[0, 1000, 180], [0, 1250, 500], [0, 800, 500]]),
      skin("leg.left", [[0, 900, 170]]),
      skin("leg.right", [[0, 1000, 500]]),
      skin("arm.right", [[0, 1000, 500]]),
    ];
    const out: IAutoMovieHumanNeutralShoulder.IOutput = humanNeutralShoulderDerive(arm("left", [0, -100, 0]), rings, "left");
    const a: number = Math.asin(0.05);
    near([out.resting], [(a * 180) / Math.PI]);
    near(out.down, [0, -Math.cos(a), Math.sin(a)]);
    near(humanSkeletonMathRotate(out.turn, [0, -1, 0]), out.down);
  });

  test("mirrors the abduction for the right arm", () => {
    const out: IAutoMovieHumanNeutralShoulder.IOutput = humanNeutralShoulderDerive(
      arm("right", [0, -100, 0]),
      [skin("trunk", [[0, 1000, -180]])],
      "right",
    );
    const a: number = Math.asin(0.05);
    near(out.down, [0, -Math.cos(a), -Math.sin(a)]);
  });

  test("brings a bent arm's elbow plane to face forward", () => {
    // The forearm leans toward +z off the plumb humerus.
    const out: IAutoMovieHumanNeutralShoulder.IOutput = humanNeutralShoulderDerive(arm("left", [0, -100, 100]), [], "left");
    near(humanSkeletonMathRotate(out.turn, [0, -1, 0]), [0, -1, 0]);
    near(humanSkeletonMathRotate(out.turn, [0, 0, 1]), [1, 0, 0]);
  });
});

/** A plumb upper arm from a shoulder 200 mm out at 1400 mm, its forearm pointing `fore`. */
function arm(side: "left" | "right", fore: AutoMovieVector3Tuple): IAutoMovieHumanNeutralBody {
  const s: number = side === "left" ? 1 : -1;
  const joint = (bone: string, position: AutoMovieVector3Tuple, toward: AutoMovieVector3Tuple): IAutoMovieHumanJointCentres.IJoint => ({
    bone: `${side}${bone}`,
    parent: null,
    position,
    toward,
    tip: null,
    radius: 40,
  });
  return humanNeutralTurnBody([
    joint("UpperArm", [0, 1400, 200 * s], [0, 1100, 200 * s]),
    joint("LowerArm", [0, 1100, 200 * s], [fore[0], 1100 + fore[1], 200 * s + fore[2]]),
    joint("Hand", [0, 850, 200 * s], [0, 800, 200 * s]),
  ]);
}

function skin(chain: string, points: AutoMovieVector3Tuple[]): IAutoMovieHumanChainRings {
  return { chain, phases: points.length, stations: [0], points: points.flat() };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
