/**
 * Living eyes over whatever a person does: spontaneous blinks, blinks that hide
 * a large shift of gaze, and the small movements of a resting gaze.
 *
 * Blinks and small movements are drawn from the performer's seed, and a
 * performer without one is refused. A spontaneous blink is left out while an
 * action already closes the eyes. The gaze itself belongs to the actions: this
 * layer moves the eyes around the point they already rest on, within their
 * anatomical range.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerEyes {
  /** The variant's tag. */
  readonly type: "eyes";

  /**
   * Spontaneous blinks a minute, on average. The time between two of them is
   * drawn anew each time. Seconds of concentration, when a person blinks less,
   * are a layer of their own with a lower rate. Absent: no spontaneous blink
   * from this layer.
   *
   * @exclusiveMinimum 0
   */
  readonly blinkRate?: number;

  /**
   * The share of the spontaneous blinks that a second blink follows at once,
   * its lids falling as the first has reopened them. The two count as one in
   * `blinkRate`. No published share was found, so none is assumed. Absent: none.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly doubleBlinks?: number;

  /**
   * How much the person has in mind, as the share of the spontaneous blinks they
   * hold back until their gaze next shifts. A blink whose layer sees no further
   * shift is left out. No published share was found, so none is assumed.
   * Absent: 0.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly cognitiveLoad?: number;

  /**
   * How a resting gaze moves. Absent: this layer moves no resting gaze.
   *
   * - `still`: the slow drift of a fixed gaze alone.
   * - `faceTriangle`: from one eye to the other to the mouth of the person
   *   looked at. While the gaze rests on something else, only the drift.
   * - `environment`: short inspections around the point looked at.
   */
  readonly fixationScan?: "still" | "faceTriangle" | "environment";

  /**
   * Whether a large shift of gaze may bring a blink that starts with it, more
   * often the larger the shift. Absent or false: no blink from a shift.
   */
  readonly saccadeBlinkCoupling?: boolean;
}
