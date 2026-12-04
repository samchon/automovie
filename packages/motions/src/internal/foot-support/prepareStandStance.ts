import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareStandRoot } from "../../compose/locomotion/prepareStandRoot";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";

/** Prepare a planted upright stance at a world floor point and yaw in degrees. */
export function prepareStandStance(
  body: IAutoMovieMotionHumanBody,
): (
  at: IAutoMovieVector3,
  yaw: number,
  arms: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >,
) => IAutoMovieMotionHumanPosture {
  const rootOf: ReturnType<typeof prepareStandRoot> = prepareStandRoot(body);
  const legsOf: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);
  const left: IAutoMovieVector3 = {
    ...body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
    y: body.measure.ankleHeight,
  };
  const right: IAutoMovieVector3 = {
    ...body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
    y: body.measure.ankleHeight,
  };
  const column: IAutoMovieMotionHumanPosture["joints"] = body.upright.joints;
  return (at, yaw, arms) => {
    const foot: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: at, yaw });
    const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: foot(left),
      right: foot(right),
    };
    const placed: IAutoMovieVector3 = rootOf(feet, yaw);
    return {
      root: placed,
      yaw,
      pitch: 0,
      roll: 0,
      joints: { ...arms, ...column },
      limbs: legsOf(yaw)(placed, feet),
    };
  };
}
