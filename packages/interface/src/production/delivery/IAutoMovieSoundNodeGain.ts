import type { AutoMovieSoundCurve } from "./AutoMovieSoundCurve";
import type { AutoMovieSoundNode } from "./AutoMovieSoundNode";

/** A node at another level. A curve of it is an envelope. */
export interface IAutoMovieSoundNodeGain {
  /** Discriminator. */
  readonly type: "gain";

  /** Linear gain. */
  readonly gain: AutoMovieSoundCurve;

  /** The node whose level changes. */
  readonly input: AutoMovieSoundNode;
}
