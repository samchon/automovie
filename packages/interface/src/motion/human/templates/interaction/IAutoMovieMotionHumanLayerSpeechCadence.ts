/**
 * The head, the brows and the breath of a person who speaks, led by the stress
 * and the phrases of their lines.
 *
 * It acts only while the performer has a line. A line without words gives no
 * accent, and one without phrases gives no breath and no blink. A finger, a
 * hand and a foot keep their goals.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerSpeechCadence {
  /** The variant's tag. */
  readonly type: "speechCadence";

  /**
   * How far the head nods on an accent, in degrees at a stress of 1. A phrase
   * that falls or rises at its end takes the head down or up by the same
   * measure. Absent: no head movement from this layer.
   *
   * @exclusiveMinimum 0
   */
  readonly headScale?: number;

  /**
   * How far the brows rise on an accent, as a facial weight at a stress of 1.
   * Absent: no brow movement from this layer.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly browScale?: number;

  /**
   * Whether the performer's breath follows the line: a quick breath in before
   * it and in its pauses, and the breath let out over each phrase. It leads the
   * breath of a `breath` layer, which goes on after the line. Absent or false:
   * the line leaves the breath alone.
   */
  readonly breathCoupling?: boolean;

  /**
   * The share of the spontaneous blinks of an `eyes` layer that wait for a
   * pause of the line. Absent: none.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly pauseBlinks?: number;
}
