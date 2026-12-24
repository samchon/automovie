import type { IAutoMovieCompiledPopulation } from "../population/IAutoMovieCompiledPopulation";
import type { IAutoMovieWorldDesign } from "./IAutoMovieWorldDesign";

/** Data and callback contracts shared by the CreateSourceOracle operations. */
export namespace IAutoMovieCreateSourceOracle {
  /**
   * Build the deterministic helpers a shot source reads through its build
   * context.
   *
   * A shot source asks where one member of a population stands while the shot is
   * still being compiled, so the answer has to be the one the compiled record
   * holds. The slot helper regenerates from that record, never from the design
   * beside it: a member stands on the terrain that the population was compiled
   * against and selects from the compiled prototype table. Distance
   * is Euclidean in metres, and ground height is the first world surface under
   * the point or zero over none.
   *
   * An id with no compiled record refuses with a `RangeError` naming it,
   * including an id that only an inherited object property would otherwise
   * answer.
   *
   * The oracle keeps references to the three props, not copies, so it answers
   * from whatever those records hold when each method is called. Slot indices
   * are passed through to the slot regenerators, which own their range checks.
   */
  export interface IProps {
    /** World whose surfaces answer ground height. */
    world: Pick<IAutoMovieWorldDesign, "surfaces">;

    /** Compiled populations by id. */
    populations: Readonly<Record<string, IAutoMovieCompiledPopulation>>;
  }
}
