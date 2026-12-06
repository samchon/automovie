import type {
  IAutoMovieChainBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareReadHumanJacobian } from "./prepareReadHumanJacobian";

/**
 * The motions of variables on a posed body.
 * Parameter body: The body.
 * Parameter variables: The variables.
 * Returns: The reader of one motion per variable, in their order, from the
 * posture posed, written by its joint angles alone, and its resolved bones.
 */
export function prepareHumanJacobian(
  body: IAutoMovieMotionHumanBody,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): (
  posture: IAutoMovieMotionHumanPosture,
  bones: readonly (IAutoMovieChainBone | undefined)[],
) => IAutoMovieMotionHumanJacobian.IMotion[] {
  const { read }: ReturnType<typeof prepareReadHumanJacobian> =
    prepareReadHumanJacobian(body, variables);
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: readonly (IAutoMovieChainBone | undefined)[],
  ): IAutoMovieMotionHumanJacobian.IMotion[] => read(posture, bones).motions;
}
