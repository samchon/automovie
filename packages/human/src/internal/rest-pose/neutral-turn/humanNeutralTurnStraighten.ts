import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { humanSkeletonMathMultiply } from "../../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnArc } from "./humanNeutralTurnArc";

/**
 * A bone's world turn that lays it straight on a line, after its parent's.
 *
 * @param body The bind skeleton.
 * @param bone The bone to lay.
 * @param previous The parent's world turn.
 * @param line The unit direction the bone should take.
 * @returns The bone's world turn: the least added turn, then the parent's.
 */
export function humanNeutralTurnStraighten(
  body: IAutoMovieHumanNeutralBody,
  bone: string,
  previous: AutoMovieQuaternionTuple,
  line: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  return humanSkeletonMathMultiply(
    humanNeutralTurnArc(
      humanSkeletonMathRotate(previous, body.direction(bone)),
      line,
    ),
    previous,
  );
}
