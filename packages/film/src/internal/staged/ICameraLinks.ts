import type { IAutoMovieWorldBounds } from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

/**
 * The solids of all bodies of a motion, and of all that stands still around them, beside
 * those of a camera, prepared once for every question of their distance.
 *
 * All links stand in one list. Each ball of the camera is
 * larger by the slack, so what touches none of them stays outside the true ball.
 */
export interface ICameraLinks {
  /** Number of the ball that keeps the camera's own radius free. */
  readonly camera: number;

  /** Number of the ball that stands for a line of sight, as thick as the slack alone. */
  readonly sight: number;

  /** Metres by which a ball is too large, and the shortest step of a sweep. */
  readonly slack: number;

  /** Number of the first link of each body. Its further links follow in order. */
  readonly first: readonly number[];

  /** Every link with a solid, by its number in the list. */
  readonly solids: readonly {
    readonly link: number;

    /** What a finding calls it: `body/link`, or the id of a thing that stands still. */
    readonly id: string;

    /** Number of the body that moves it, or the bounds in the world in which a thing that stands still meets the camera's ball. */
    readonly of: number | IAutoMovieWorldBounds;
  }[];

  /** The prepared solids of the whole list. */
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
}
