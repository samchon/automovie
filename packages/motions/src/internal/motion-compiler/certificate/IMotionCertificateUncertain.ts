import type { IMotionSpan } from "./IMotionSpan";

/** No violation was found, but a span stayed undecided at its resolution. */
export interface IMotionCertificateUncertain {
  success: false;
  type: "uncertain";

  /** The undecided margin's place in the list. */
  index: number;

  /** The undecided span. */
  span: IMotionSpan;

  /** The margin read inside that span. */
  margin: number;
}
