import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

import type { ICentre } from "./ICentre";
import { describe } from "./describe";

export function inventory(): Record<string, ICentre[]> {
  return Object.fromEntries(
    Object.entries(AutoMovieHumanF1Placing.PATHS).map(
      ([family, names]: [string, string[]]): [string, ICentre[]] => [
        family,
        names.map(describe),
      ],
    ),
  );
}
