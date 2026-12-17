import type {
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import { humanJawFlexion } from "./humanJawFlexion";

/** Invert the increasing branch only, even if both branches attain this distance. */
export function readHumanJawSeparation(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  separation: number,
): IAutoMovieHumanJawArticulation {
  if (jaw.type === "chord")
    throw new Error("The jaw has no registered upper incisal edge.");
  if (!(separation >= 0 && separation <= jaw.maximum))
    throw new RangeError("Separation exceeds the registered range.");
  const beginsAtRest: boolean = jaw.phase <= 0;
  if (beginsAtRest && separation < jaw.neutral)
    throw new RangeError("Separation is below the opening branch of the jaw's circle.");
  return {
    flexion: separation === jaw.maximum
      ? jaw.flexionLimit
      : beginsAtRest && separation === jaw.neutral
        ? 0
        : humanJawFlexion(jaw, separation) * (180 / Math.PI),
    jawForward: 0,
    jawLeft: 0,
    jawRight: 0,
  };
}
