import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { evaluateSum } from "./evaluateSum";

/** The value of what the text writes out, or `null` for a number that depends on something else. */
export function readWritten(value: IAutoMovieStagingNumber): number | null {
  if (typeof value === "number") return value;
  return value.type === "sum"
    ? evaluateSum(
        value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
        readWritten,
      )
    : null;
}
