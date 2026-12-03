import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { ISteppingFootStep as IStep } from "./ISteppingFootStep";
import type { ISteppingFootSide as ISide } from "./ISteppingFootSide";
import { prepareRangeSteppingFootSide as prepareSide } from "./prepareRangeSteppingFootSide";

/*
 * The stepping foot's goal, its heading and pitch, and its toes' joint, world
 * metres.
 */
export function prepareRangeSteppingFootStep(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IStep {
  const point: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const { leg }: ISide = prepareSide(side);
  return (posture) => {
    const goal: IAutoMovieHumanLimbGoal = leg(posture)!;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: goal.point,
      rotation: goal.rotation!,
    };
    return {
      goal,
      placement,
      direction: humanFootHeadingPitch(placement.rotation),
      forefoot: point(placement),
    };
  };
}
