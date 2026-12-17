import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** A margin is neither proven nor broken at the certificate's resolution. */
export interface IMotionUncertainRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "uncertain";

  /** The margin, reach or joint left unproven. */
  readonly margin: string;

  /** The unproven span, film seconds. */
  readonly span: readonly [start: number, end: number];
}
