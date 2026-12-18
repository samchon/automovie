import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

/**
 * One straight wall between two corners of a storey's plan.
 *
 * Its own direction runs from the corner with the lesser `x`, then the lesser
 * `y`, so both rooms beside it read the same wall.
 */
export interface IBuildingWall {
  /** Its name in the storey, made of its two ends. */
  readonly key: string;

  /** Index of its first corner in the storey's points. */
  readonly from: number;

  /** Index of its second corner. */
  readonly to: number;

  /** The room on the left of its direction, or `null` for the outdoors. */
  readonly left: string | null;

  /** The room on its right, or `null` for the outdoors. */
  readonly right: string | null;

  /** Its thickness, half on each side, metres. */
  readonly thickness: number;

  /** Its faces. */
  readonly finish: IAutoMovieEnvironmentFinish;
}
