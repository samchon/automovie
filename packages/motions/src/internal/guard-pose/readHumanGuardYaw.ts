import type { AutoMovieHumanSide } from "@automovie/interface";

/** Read the signed guard rotation in degrees. */
export function readHumanGuardYaw(
  degrees: number,
  side: AutoMovieHumanSide,
  turns: number = 0,
): number {
  return (degrees + 360 * turns) * (side === "right" ? 1 : -1);
}
