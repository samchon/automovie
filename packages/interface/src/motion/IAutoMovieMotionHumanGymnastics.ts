import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * A handstand kicked up from standing, held and stepped down.
 *
 * The hands are placed on the floor a shoulder width apart, as far ahead of the
 * feet as the standing legs let the hips go with the trunk pitched 120 degrees
 * over the hands (provisional). Over the first half of the entry the body folds
 * forward and the hands come down under the shoulders, which stand the arms'
 * reach above the wrists; over the second the trunk swings about the shoulders,
 * which stay where they are, and the legs follow straight until the body stands
 * inverted with the hips over the shoulders and the shoulders over the hands.
 * The palms lie flat, and a loaded wrist extends to about 80 degrees, short of
 * the 90 a vertical forearm needs (McLaren et al. 2015 report about 85 for
 * trained gymnasts at impact), so the arms lean over the fingers as far as the
 * wrist requires and the chest tips with them, the centre of mass kept over
 * the palms. The exit is the entry reversed: over its first half the legs
 * swing back down about the shoulders while the hands still bear, until the
 * feet stand where the fold stands them, and over its second the trunk unfolds
 * over the feet. The entry and the exit take 1.5 s each (provisional) and the
 * hold is the author's. Balance in the hold is by the wrists first (Kerwin and
 * Trewartha 2001); no sway is drafted yet.
 *
 * Events: `handsDown` at the entry's middle, `inverted` (`ready`), `relax` as
 * the hold ends, `release` at the exit's middle, when the feet bear again and
 * the hands are about to leave the floor, and `standing` as the body stands.
 *
 * Other laws plan the floor rolls, the cartwheel, the salto, the round-off, the
 * handspring and the vault. Not drafted: bars and rings, which need swings
 * about a bar support.
 */
export namespace IAutoMovieMotionHumanGymnastics {
  /** Parameters. */
  export interface IParams {
    /** Seconds held inverted, at least 0: the author's, since no source times a held handstand. */
    hold: number;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }
}
