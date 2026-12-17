import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/** The chord between neutral and posed lower incisor midpoints, millimetres. */
export function humanJawOpening(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  flexion: number,
): number {
  if (jaw.type !== "chord") {
    if (!(flexion >= 0 && flexion <= jaw.flexionLimit))
      throw new RangeError("Flexion exceeds the registered range.");
    if (flexion === jaw.flexionLimit) return jaw.travel;
  }
  return 2 * jaw.reach * Math.sin((flexion * Math.PI) / 360);
}
