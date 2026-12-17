import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/** Recognize the stock upright's keybed and independent damper articulation. */
export function isUprightPiano(
  { prop }: IAutoMovieMotionHumanPropReader,
): boolean {
  const affordances: readonly IAutoMovieAffordance[] | undefined = prop.affordances;
  return affordances?.some(({ id, kind }): boolean => id === "keybed" && kind === "surface") === true &&
    affordances.some(({ id, rides }): boolean => id === "damperPedal" && rides === "damperPedalHinge");
}
