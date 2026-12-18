/**
 * The bind's thumb, a pose convention like the fingers': its base's place and
 * each bone's direction in the hand's frame on its knuckles. A direction is
 * `[spread, flexion]` in degrees: spread from the hand's axis toward the thumb's
 * side, then flexion toward the palm (`AutoMovieHumanHandPosture.THUMB` holds
 * the numbers and their basis).
 */
export interface IAutoMovieHumanHandThumbPosture {
  /**
   * The carpometacarpal joint from the index finger's knuckle along, across
   * and through the palm, per distance from the wrist centre to knuckle III.
   */
  base: readonly number[];

  /** The metacarpal, CMC to MCP: `[spread, flexion]`, degrees. */
  metacarpal: readonly number[];

  /** The proximal phalanx, MCP to IP: `[spread, flexion]`, degrees. */
  proximal: readonly number[];

  /** The distal phalanx, IP to the tip: `[spread, flexion]`, degrees. */
  distal: readonly number[];
}
