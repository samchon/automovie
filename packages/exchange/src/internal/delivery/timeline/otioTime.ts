import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { otioSchema } from "./otioSchema";

/** Write a time of whole frames. */
export function otioTime(
  value: number,
  rate: IAutoMovieProductionFrameRate,
): object {
  return {
    OTIO_SCHEMA: otioSchema("RationalTime"),
    rate: rate.numerator / rate.denominator,
    value,
  };
}
