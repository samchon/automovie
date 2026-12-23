import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingKeys } from "../keys/IAutoMovieStagingKeys";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingPace } from "../term/IAutoMovieStagingPace";
import type { IAutoMovieStagingBaseCorrection } from "./IAutoMovieStagingBaseCorrection";
import type { IAutoMovieStagingBaseRoot } from "./IAutoMovieStagingBaseRoot";

/**
 * A movement of one body from which everything else departs as little as it can.
 *
 * It is played as it stands wherever nothing speaks against it. Where a
 * relation, a goal, a range, the balance or the clearance does not hold on it,
 * only those moments and only the coordinates concerned are solved, and the
 * answer nearest to the base is taken. The played motion is the base plus these
 * corrections, and the report states how far each of them goes.
 *
 * A base has no rank. Every wish is stronger, and the base decides all freedom
 * that they leave. A coordinate that no base names keeps its rest value there.
 * Without any base a staging is solved from its wishes alone, by the same rules.
 *
 * Keys stand at declared moments, so a base inside a cycle repeats with it and
 * stretches with its period. Two bases may follow each other or name different
 * coordinates. Two that name one coordinate at one time are refused unless the
 * later one takes over by `ramp`. An addition lies on top of the base before
 * anything is corrected.
 */
export interface IAutoMovieStagingBase extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "base";

  /** The body. */
  readonly body: string;

  /** When it counts. Before its first key it keeps that key's values. */
  readonly during: IAutoMovieStagingInterval;

  /**
   * Values of coordinates at moments. A coordinate that a key does not name is
   * joined across that key.
   */
  readonly keys: readonly IAutoMovieStagingKeys.IKey[];

  /**
   * The root link. Absent, a path of the body, its mass or what bears it places
   * the root.
   */
  readonly root?: IAutoMovieStagingBaseRoot;

  /**
   * How time runs between the keys. A keyed pace joins them by cubics. With an eased
   * one whose `passes` is below 1 a coordinate goes through its last key and runs on
   * until that movement is over, at most to the end of `during`.
   */
  readonly pace: IAutoMovieStagingPace;

  /** Id of a symmetry of the rig through which it is read. */
  readonly symmetry?: string;

  /**
   * Seconds from its begin over which it takes over from the base before it. A stated
   * state at the begin of the staging counts as the base before the first one, and so
   * does the state from which a staging goes on. Absent, 0, and a jump between the two
   * is reported.
   *
   * @minimum 0
   */
  readonly ramp?: number;

  /** What a correction of this base may do. Absent, the rig alone decides. */
  readonly correction?: IAutoMovieStagingBaseCorrection;
}
