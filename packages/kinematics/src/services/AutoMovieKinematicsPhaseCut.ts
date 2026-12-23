import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Cut time where the relations change. */
export namespace AutoMovieKinematicsPhaseCut {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The second of each moment. Not a number for one that never comes. */
    readonly seconds: Float64Array;

    /** Preferred durations that gave way, which are handed on. */
    readonly missed: readonly IAutoMovieResolvedSchedule.IMiss[];
  }

  /**
   * Divide the time of the staging into phases with unchanging relations.
   *
   * The phases follow each other without a gap from begin to end. Two moments
   * within the tolerance of time are one cut, the smaller number names it, and
   * both have the same second to the last bit in the answer. A relation that would
   * last less than the tolerance is refused, because no phase could hold it. A
   * staging whose end is its begin has one phase without length, in which all holds
   * that is stated there. A statement whose moments never come is in no phase.
   *
   * It also checks what only times can show: that an interval does not end
   * before it begins, that bodies exist while a statement needs them, that the
   * stated shares of a load sum to 1 at most, and that a body which passes from
   * one holder to the next is never without one unless its flight is meant. It is
   * meant when the next relation states how it begins.
   *
   * The cost grows with the moments and the relations.
   */
  export function cut(props: IProps): IAutoMovieStagingResult<IAutoMovieResolvedSchedule> {
    // @todo Sort the moments, join those within the tolerance and list what
    // holds between neighbours. The movement of a mass is solved for each phase,
    // and the player reads who holds whom from it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPhaseCut.cut", props);
  }
}
