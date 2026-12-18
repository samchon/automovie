import type { IMotionSpan } from "./IMotionSpan";

/**
 * No violation was found up to a span that stayed undecided at its resolution.
 */
export interface IMotionCertificateUncertain {
  success: false;
  type: "uncertain";

  /** The undecided margin's place in the list. */
  index: number;

  /** The undecided span. */
  span: IMotionSpan;

  /** The margin read inside that span. */
  margin: number;

  /** The spans proven for each margin, in the order of the list. */
  proven: readonly (readonly IMotionSpan[])[];
}
