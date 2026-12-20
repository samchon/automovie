import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IRatio } from "./IRatio";

export function displayTime(value: IRatio): number {
  return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: value.n, exponent: 0 },
    { significand: value.d, exponent: 0 },
  );
}
