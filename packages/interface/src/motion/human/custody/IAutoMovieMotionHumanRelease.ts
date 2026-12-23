import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/**
 * Letting go: a hand opens on what it holds, and the held prop leaves it at the
 * hand's own velocity.
 *
 * A prop that rests on something the hand held back, such as an arrow on a drawn
 * string, is launched by `launch` along its line instead.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export namespace IAutoMovieMotionHumanRelease {
  /** Parameters. */
  export interface IParams {
    /** The opening hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * The prop the hand lets go of. When absent, it is what the hand holds as the
     * action is entered, or nothing beside a `launch`.
     */
    prop?: string;

    /**
     * A prop launched along its own line at a launcher's speed: an arrow on the
     * drawn string.
     */
    launch?: IParamsLaunch;
  }

  /** The launch object of {@link IParams}. */
  export interface IParamsLaunch {
    /** The launched prop's subject. */
    prop: string;
    /** The prop's point its line starts from, such as an arrow's `nock`. */
    from: string;
    /** The point its line runs to, such as the arrow's `tip`. */
    to: string;
    /**
     * The launcher's speed along the line, metres per second, as the author
     * states it. The hand's own velocity is added.
     */
    speed: number;
  }
}
