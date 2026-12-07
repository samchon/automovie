/**
 * A continued fit's start: the swivel, null where an interval vanished, whether
 * the arc the seed was admitted in vanished, and whether it vanished because no
 * swivel at all takes the rotation (`IAutoMovieSwivelSeed`).
 */
export interface IHingedStart {
  swivel: number | null;
  vanished: boolean;
  unreached: boolean;
}
