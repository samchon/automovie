import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanFrameFixedPoint,
} from "../../posture/internal/prepareHumanFrameFixedPoint";

/*
 * The point a leg's knee bends toward: ahead of the knee's rest place on the
 * body turned to the heading, at a yaw.
 * Parameter body: The body.
 * Parameter heading: The jump's heading, degrees.
 * Returns: The stage of a leg's side and its pole's heading, degrees, which
 * gives the pole's reader, world metres, at a root, world metres.
 */
export function prepareJumpAirborneKnee(
  body: IAutoMovieMotionHumanBody,
  heading: number,
): (
  side: AutoMovieHumanSide,
  yaw: number,
) => (root: IAutoMovieVector3) => IAutoMovieVector3 {
  const left: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameFixedPoint(
      heading,
      body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    );
  const right: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameFixedPoint(
      heading,
      body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!,
    );
  return (
    side: AutoMovieHumanSide,
    yaw: number,
  ): ((root: IAutoMovieVector3) => IAutoMovieVector3) => {
    const lower: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      side === "left" ? left : right;
    const pole: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameFixedPoint(yaw, { x: 0, y: 0, z: 1 });
    return (root: IAutoMovieVector3): IAutoMovieVector3 => pole(lower(root));
  };
}
