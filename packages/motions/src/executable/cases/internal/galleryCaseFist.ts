import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * One hand closed into a fist for the pose gallery. The angles are authored so
 * that every segment of every finger is seen to bend; no source gives them.
 *
 * @param side The hand.
 * @returns The clinical angles by bone, in degrees.
 */
export function galleryCaseFist(
  side: AutoMovieHumanSide,
): Partial<Record<AutoMovieHumanoidBone, [number, number, number]>> {
  const out: ReturnType<typeof galleryCaseFist> = {
    [`${side}ThumbProximal`]: [40, 0, 0],
    [`${side}ThumbDistal`]: [50, 0, 0],
  };
  for (const digit of ["Index", "Middle", "Ring", "Little"] as const) {
    out[`${side}${digit}Proximal`] = [85, 0, 0];
    out[`${side}${digit}Intermediate`] = [95, 0, 0];
    out[`${side}${digit}Distal`] = [95, 0, 0];
  }
  return out;
}
