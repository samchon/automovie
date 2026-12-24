import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

/**
 * The solids of all bodies of a motion beside those of a camera, prepared once
 * for every question of their distance.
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

  /** Every link with a solid, by the number of its body and its own number in the list. */
  readonly solids: readonly { readonly body: number; readonly link: number; readonly id: string }[];

  /** The prepared solids of the whole list. */
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
}
