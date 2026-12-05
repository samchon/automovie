import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

/** Select the material's explicit site reader before its articulation companion. */
export function readHumanObjectArticulateSite(
  prop: Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">,
): IAutoMovieMotionHumanProp["articulateSite"] {
  return prop.articulateSite ?? prop.articulate?.site;
}
