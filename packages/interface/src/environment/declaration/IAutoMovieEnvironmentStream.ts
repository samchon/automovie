import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentPathPoint } from "./IAutoMovieEnvironmentPathPoint";

/**
 * Water that runs along a way, on which nobody walks.
 *
 * Its surface is level across and falls evenly between its bends. Each bend is
 * level at its point's height, with mitred borders. It lies with its borders
 * strictly inside the parcel. Where its way would cross itself, or leaves a leg no
 * length between two bends, it is left out with a finding.
 */
export interface IAutoMovieEnvironmentStream {
  /** Id, unique among the terrain's streams. */
  id: string;

  /**
   * The middle of its surface from where it comes to where it goes, neighbours at
   * different places of the plan. Where it climbs, it is laid as stated, with a
   * finding.
   *
   * @minItems 2
   */
  points: readonly IAutoMovieEnvironmentPathPoint[];

  /**
   * Full width, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * How deep its bed lies under its surface, the same everywhere, metres. When
   * absent, the bed is not known, and no plant stands in it.
   *
   * @minimum 0
   */
  depth?: number;

  /** How the banks return to the relief. */
  grade: IAutoMovieEnvironmentGrade;

  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;
}
