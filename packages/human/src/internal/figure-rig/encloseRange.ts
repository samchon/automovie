import type { IAutoMovieRigRange } from "@automovie/interface";

/** The least range that holds another one and some values, such as the rest of a joint. */
export function encloseRange(
  { least, most }: IAutoMovieRigRange,
  ...values: readonly number[]
): IAutoMovieRigRange {
  return { least: Math.min(least, ...values), most: Math.max(most, ...values) };
}
