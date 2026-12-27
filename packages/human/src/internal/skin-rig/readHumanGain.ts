import type { IAutoMovieHumanFace } from "@automovie/interface";

/**
 * This person's own strength of one motion of the face, a share of the usual one.
 *
 * @param gains The strengths that the person states.
 * @param motion Channel of the face or control of the tongue.
 */
export function readHumanGain(
  gains: IAutoMovieHumanFace["gains"],
  motion: string,
): number {
  return Math.max(0, gains?.[motion] ?? 1);
}
