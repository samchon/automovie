import type { AutoMovieSoundCurve } from "./AutoMovieSoundCurve";
import type { AutoMovieSoundNode } from "./AutoMovieSoundNode";

/** What a filter of second order leaves of a node, 12 dB per octave. */
export interface IAutoMovieSoundNodeFilter {
  /** Discriminator. */
  readonly type: "filter";

  /**
   * Which part passes: the tones below `hz`, those above it, or a band about it
   * that keeps its level at `hz`.
   */
  readonly pass: "low" | "high" | "band";

  /**
   * Corner or centre frequency in hertz. A value at or above half the sample rate
   * is read as just below it.
   *
   * @exclusiveMinimum 0
   */
  readonly hz: AutoMovieSoundCurve;

  /**
   * Quality of the filter: the centre frequency over the width of a band, or the
   * gain at the corner. The default corner has no peak.
   *
   * @exclusiveMinimum 0
   * @default 0.7071067811865476
   */
  readonly q?: number;

  /** The node that is filtered. */
  readonly input: AutoMovieSoundNode;
}
