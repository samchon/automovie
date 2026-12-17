import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/** Write a `RationalTime.1` of whole frames. */
export function otioTime(
  value: number,
  rate: IAutoMovieProductionFrameRate,
): object {
  return {
    OTIO_SCHEMA: "RationalTime.1",
    rate: rate.numerator / rate.denominator,
    value,
  };
}
