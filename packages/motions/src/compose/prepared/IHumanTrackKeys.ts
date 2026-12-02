import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/*
 * What every track's keys hold: its window and, when it fades, its weight's
 * keys, each 0 to 1.
 */
export interface IHumanTrackKeys {
  /* The action second it starts to write. */
  start: number;

  /* The action second it stops. */
  end: number;

  /* Its weight's keys; full weight when absent. */
  weight?: readonly AutoMovieEngineMotionKeyCurve.IKey[];
}
