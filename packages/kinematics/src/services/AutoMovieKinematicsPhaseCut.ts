import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { bindPhases } from "../internal/phase-cut/bindPhases";
import { cutPhases } from "../internal/phase-cut/cutPhases";

/** Cut time where the relations change. */
export namespace AutoMovieKinematicsPhaseCut {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The second of each moment, `Infinity` for one that never comes. */
    readonly seconds: Float64Array;

    /** Observe each new boundary before its insertion. A reused cut emits nothing. */
    readonly onBoundary?: () => void;

    /** Preferred durations that gave way, which are handed on. */
    readonly missed: readonly IAutoMovieResolvedSchedule.IMiss[];
  }

  /**
   * Divide the time of the staging into phases with unchanging relations.
   *
   * The phases follow each other without a gap from begin to end. Two moments
   * within the tolerance of time are one cut, the smaller number names it, and
   * both have the same second to the last bit in the answer. A
   * staging whose end is its begin has one phase without length, in which all holds
   * that is stated there. A statement whose moments never come is in no phase. One
   * in a group that is called off ends at the first cut that comes, and does not
   * happen when that is no later than its begin.
   *
   * It also checks what only times can show: that every moment lies in the staging,
   * that an interval lasts at least the tolerance and does not end before it begins, that bodies exist while a statement needs them, that the
   * stated shares of a load sum to 1 at most at every second, and that a body which
   * passes from one holder to the next is never without one unless its flight is
   * meant. It is meant when the next relation states how it begins.
   *
   * The phases stand beside every error. A moment outside the staging keeps its own second, and
   * what it bounds holds as far as the staging goes. A statement whose end does not come after its
   * begin is in no phase, and a reader leaves it out too. In a time without a holder and with
   * too much of a load the phases name the relations as they are stated.
   *
   * The cost grows with the moments and the relations.
   */
  export function cut(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieResolvedSchedule, IAutoMovieResolvedSchedule> {
    return cutPhases(props);
  }

  /**
   * Answer the cuts of one leg, whose times are set again and again.
   *
   * The last answer is given once more, as the same object, where the seconds and the statements
   * are those that were asked last. It lives as long as the one who binds it.
   *
   * @param answers Who divides the time.
   */
  export function bind(answers: typeof cut): typeof cut {
    return bindPhases(answers);
  }
}
