import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";

/**
 * A reading whose centre is moved by a shift over the same bearing points, so
 * every value `measure` derives from the centre judges the shifted one.
 */
export function shiftHumanBalanceRead(
  reading: IAuthoredHumanBalanceRead,
  shift: IAutoMovieVector3 | undefined,
): IAuthoredHumanBalanceRead {
  if (shift === undefined) return reading;
  return {
    ...reading,
    placed: {
      ...reading.placed,
      centre: AutoMovieCoreVector3.add(reading.placed.centre, shift),
    },
  };
}
