import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanBodyFitFit } from "./prepareHumanBodyFitFit";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { vclose } from "../../../../../test/src/features/internal/vclose";

/** The left arm's clinical angles: the variables the fit moves. */
const ARM: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "angle", bone: "leftUpperArm", axis: 0 },
  { kind: "angle", bone: "leftUpperArm", axis: 1 },
  { kind: "angle", bone: "leftUpperArm", axis: 2 },
  { kind: "angle", bone: "leftLowerArm", axis: 0 },
];

/**
 * Pins the static solver's feasibility, convergence and target residual in
 * millimetres when only the left arm's angles can move. The public
 * `AutoMovieMotionHumanPose.fit` requires at least one hold, chooses the
 * variables for the whole body and returns the authored posture and draws.
 *
 * The body is built whole (`humanFixtureBody`): the fit reads its rig, ranges
 * and colliders. The average man stands with his arms 25 degrees out; only the
 * left arm's four angles move.
 *
 * Scenarios:
 *
 * 1. With no target the fit keeps the preferred posture, feasible.
 * 2. The left wrist brought 15 cm up and 20 cm forward lands there within the
 *    fit's tolerance, converged and feasible, and the right arm, not a
 *    variable, stays.
 * 3. A wrist goal two metres away, past the arm's reach, is not feasible, its
 *    residual over a metre.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines static target fit with pose preference, active variables and a measured infeasible residual.
 * @evidence contracts/development/testing.md#behavioral-verification Fits a complete rig with zero, reachable and unreachable wrist targets, varying only four left-arm angles.
 * @evidence contracts/development/testing.md#independent-expectations A 0.15 m up and 0.2 m forward goal must meet declared tolerance. The right arm stays fixed and a 2 m goal leaves residual greater than 1 m.
 */
export async function test_motions_posture_body_fit(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    // The arms held 25 degrees out, clear of the trunk's colliders: at rest the
    // fixture's arm lies within the fit's clearance of the trunk.
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const readFit: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareHumanBodyFitFit({ body, variables: ARM });
  function bones(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(display(posture));
  }
  const rest: IAutoMovieResolvedBones = bones(standing);
  const wrist: IAutoMovieVector3 =
    rest[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  function fit(
    goal?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanBodyFitTypes.IResult {
    return readFit({
      posture: standing,
      targets: goal === undefined ? [] : [{ bone: "leftHand", goal }],
    });
  }

  // 1. No target.
  const still: IAutoMovieMotionHumanBodyFitTypes.IResult = fit();
  TestValidator.predicate(
    "no target keeps the preferred posture",
    still.feasible &&
      vclose(
        bones(still.posture)[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        wrist,
        1e-9,
      ),
  );

  // 2. A reachable goal.
  const goal: IAutoMovieVector3 = {
    x: wrist.x,
    y: wrist.y + 0.15,
    z: wrist.z + 0.2,
  };
  const reached: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(goal);
  const shown: IAutoMovieResolvedBones = bones(reached.posture);
  TestValidator.predicate(
    "the wrist on its goal, the other arm still",
    reached.feasible &&
      reached.converged &&
      reached.residuals[0]!.point <= 0.5 &&
      AutoMovieEngineVector3.distance(
        shown[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        goal,
      ) <= 0.0005 &&
      vclose(
        shown[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        rest[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        1e-9,
      ),
  );

  // 3. Out of reach.
  const far: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
    x: wrist.x + 2,
    y: wrist.y,
    z: wrist.z,
  });
  TestValidator.predicate(
    "an unreachable goal is not feasible",
    !far.feasible && far.residuals[0]!.point > 1000,
  );
}
