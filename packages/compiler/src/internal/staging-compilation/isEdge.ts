import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

/** Whether an answer of a solve speaks of a border of what bears a mass. */
export function isEdge(
  { statement, part }: AutoMovieKinematicsPoseSolve.IAnswer,
): boolean {
  return statement === -1 && part === "edge";
}
