import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import { signedValue } from "./signedValue";

/** A number or a curve, times a factor and moved by an offset. */
export function scaleScalar(
  scalar: AutoMovieResolvedNumbers<IAutoMovieStagingScalar>,
  factor: number,
  offset: number,
): AutoMovieResolvedNumbers<IAutoMovieStagingScalar> {
  if (typeof scalar === "number") return signedValue(factor, scalar) + offset;
  return {
    ...scalar,
    keys: scalar.keys.map(({ at, value, rate }) => ({
      at,
      value: signedValue(factor, value) + offset,
      ...(rate === undefined ? {} : { rate: signedValue(factor, rate) }),
    })),
  };
}
