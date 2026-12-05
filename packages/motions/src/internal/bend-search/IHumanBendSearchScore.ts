/**
 * What the engine's swivel sweep orders candidates by: `overshoot` first,
 * compared exactly, then `deviation`.
 */
export interface IHumanBendSearchScore {
  /**
   * The first key; a getter where `floor` is given, read only where a
   * comparison needs it.
   */
  overshoot: number;

  /**
   * A certified lower bound of `overshoot` known without reading it
   * (`ICandidate.floor`); absent, `overshoot` is read at once.
   */
  floor?: number;

  /**
   * Whether `overshoot` is above 0, agreeing with it, where that is cheaper
   * to learn (`ICandidate.positive`); absent, legality is read off
   * `overshoot`.
   */
  positive?: () => boolean;

  /**
   * The second key, or its certified lower bound where `exact` is given.
   */
  deviation: number;

  /**
   * The exact second key, read only where its bound cannot decide a
   * comparison (`hingedSwivelAhead`).
   */
  exact?: () => number;
}
