import type {
  IAutoMovieMotionClock,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Inputs and clocks of the touchscreen stroke.
 */
export namespace swipeTouchscreenStroke {
  /*
   * The points and times of a swipe.
   */
  export interface IProps {
    /*
     * The contact's opening point, world metres.
     */
    first: IAutoMovieVector3;

    /*
     * The contact's closing point, world metres.
     */
    last: IAutoMovieVector3;

    /*
     * The fingertip's rest point, world metres.
     */
    rest: IAutoMovieVector3;

    /*
     * The chosen contact duration before tempo, seconds.
     */
    duration: number;

    /*
     * Action start in the film, seconds.
     */
    start: number;

    /*
     * The factor multiplying each moving span.
     */
    tempo: number;
  }

  /*
   * A clock and the points it reads through the contact.
   */
  export interface IStroke {
    /*
     * The complete phrase clock, in local seconds.
     */
    clock: IAutoMovieMotionClock;

    /*
     * Local second when the glass first bears.
     */
    touchIn: number;

    /*
     * Local second when the glass stops bearing.
     */
    touchOut: number;

    /*
     * Place the linear stroke at its local ratio.
     */
    point(ratio: number): IAutoMovieVector3;
  }

  /*
   * Admit the authored contact seconds or use Jeong's measured duration.
   */
  export function duration(request?: number): number {
    return AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      request ?? SWIPE_SECONDS,
      0,
      "s",
    );
  }
}

/*
 * Mean contact time in seconds for a single-finger swipe (Jeong, Table 2.6).
 */
const SWIPE_SECONDS: number = 0.2851;
