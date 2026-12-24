import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";

/** What was found of one pair over a part of the time. */
export interface IReadPair extends Pick<
  IPairFinding,
  "interval" | "least" | "worst" | "outcome"
> {
  readonly pair: IAskedPair;
}
