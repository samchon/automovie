import type { IAskedPair } from "../staging-reporting/IAskedPair";

/** The distances of one pair at the seconds at which it was read. */
export interface ISampledPair {
  readonly pair: IAskedPair;

  /** Why these solids have no distance, or `null`. */
  readonly missing: string | null;

  /** The seconds, rising. */
  readonly seconds: readonly number[];

  /** Metres at each second. Beyond the gap that was asked it may be a lower bound. */
  readonly distances: Float64Array;
}
