import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * A posture tipped forward about the hips.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter pitch: Forward pitch added, degrees.
 * Parameter back: How far the hips move back along the heading, metres.
 * Returns: The tipped posture.
 */
export function humanTrunkPoseTip(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  back: number,
): IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: posture.root,
    yaw: posture.yaw,
  };
  const target: IAutoMovieVector3 = humanFramePoint(frame, {
    x: hips.x,
    y: hips.y,
    z: hips.z - back,
  });
  const tipped: IAutoMovieMotionHumanPosture = {
    ...posture,
    pitch: posture.pitch + pitch,
  };
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(tipped),
    hips,
  );
  return { ...tipped, root: AutoMovieEngineVector3.subtract(target, offset) };
}
