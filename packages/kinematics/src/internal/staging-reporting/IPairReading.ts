import type { IPairFinding } from "./IPairFinding";

/** What was read of a pair, without what names it. */
export type IPairReading = Pick<
  IPairFinding,
  "interval" | "least" | "worst" | "outcome"
>;
