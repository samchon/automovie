import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFrame } from "../../posture/internal/HumanFrame";
import { StandData } from "./StandData";
import { standRoot } from "./standRoot";
import { standUpright } from "./standUpright";
import { standingLegs } from "./standingLegs";

export function standStance(
  body: IAutoMovieMotionHumanBody,
  at: IAutoMovieVector3,
  yaw: number,
  arms: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >,
): IAutoMovieMotionHumanPosture {
  const frame: IAutoMovieMotionHumanFrame = { origin: at, yaw };
  function foot(side: AutoMovieHumanSide): IAutoMovieVector3 {
    const rest: IAutoMovieVector3 = body.rest.get(`${side}Foot`)!;
    return HumanFrame.point(frame, {
      x: rest.x,
      y: body.measure.ankleHeight,
      z: rest.z,
    });
  }
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: foot("left"),
    right: foot("right"),
  };
  const placed: IAutoMovieVector3 = standRoot(body, feet, yaw, StandData.DROP);
  return {
    root: placed,
    yaw,
    pitch: 0,
    roll: 0,
    joints: { ...arms, ...standUpright.of(body).joints },
    limbs: standingLegs(body, placed, yaw, feet, StandData.TOE_OUT),
  };
}
