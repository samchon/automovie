import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { HumanDrinkingArmSelectReference } from "./HumanDrinkingArmSelectReference";
import type { IHumanDrinkingArmObservation } from "./IHumanDrinkingArmObservation";
import { readHumanDrinkingArm } from "./readHumanDrinkingArm";

/*
 * Prepare actual arm observations for one synchronous unchanged-body search.
 */
export function prepareHumanDrinkingArmRead(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
  referred: boolean,
  axis?: IAutoMovieVector3,
  select?: HumanDrinkingArmSelectReference,
) => IHumanDrinkingArmObservation {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;

  // The body without this arm, posed once for the posture the search is
  // on: the candidates of one search differ only in this arm's goal.
  let based: IDrinkingPose | undefined;
  function base(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    if (based === undefined || based.posture !== posture) {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      delete limbs[`${side}Arm`];
      based = {
        posture,
        pose: resolveHumanPosture(body, { ...posture, limbs }, undefined, undefined, resolution).pose,
      };
    }
    return based.pose;
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
    referred: boolean,
    axis?: IAutoMovieVector3,
    select?: HumanDrinkingArmSelectReference,
  ): IHumanDrinkingArmObservation =>
    readHumanDrinkingArm(
      body,
      posture,
      side,
      goal,
      referred,
      axis,
      resolution,
      projection,
      base,
      select,
    );
}

/*
 * A posture and the pose it resolves to.
 */
interface IDrinkingPose {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
}
