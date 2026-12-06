import type { IEquineBankSpan } from "./IEquineBankSpan";

/**
 * A slide's span with the reader of its share.
 */
export interface IEquineBankPitchSpan extends IEquineBankSpan {
  share: (t: number) => number;
}
