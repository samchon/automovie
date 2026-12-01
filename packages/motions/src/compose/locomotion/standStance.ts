import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { standRoot } from "./standRoot";
import { standingLegs } from "./standingLegs";
import { readUpright } from "./standUpright";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
    const rest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return humanFramePoint(frame, {
      x: rest.x,
      y: body.measure.ankleHeight,
      z: rest.z,
    });
  }
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: foot("left"),
    right: foot("right"),
  };
  const placed: IAutoMovieVector3 = standRoot(body, feet, yaw);
  return {
    root: placed,
    yaw,
    pitch: 0,
    roll: 0,
    joints: { ...arms, ...readUpright(body).joints },
    limbs: standingLegs(body, placed, yaw, feet),
  };
}
