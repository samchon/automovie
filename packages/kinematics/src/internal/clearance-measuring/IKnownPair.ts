import type { IAutoMovieResolvedClearance } from "@automovie/interface";

/** What is known of a pair over a time. */
export type IKnownPair = Pick<IAutoMovieResolvedClearance, "interval" | "answer" | "least" | "worst" | "missing"> & {
  readonly startsBelow?: boolean;
  readonly endsBelow?: boolean;
};
