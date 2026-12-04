import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A foot's toe flexion in a posture, degrees.
 */
export function walkStrideToesOf(
  { joints }: Pick<IAutoMovieMotionHumanPosture, "joints">,
  side: AutoMovieHumanSide,
): number {
  return (side === "left" ? joints.leftToes : joints.rightToes)?.[0] ?? 0;
}
