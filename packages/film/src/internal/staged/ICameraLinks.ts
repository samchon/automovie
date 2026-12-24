import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

/**
 * The solids of all bodies of a motion beside those of a camera, prepared once
 * for every question of their distance.
 *
 * All links stand in one list. A proof lets go of the slack, so each ball of the
 * camera is larger by it, and what is proven to touch none of them stays outside
 * the true ball.
 */
export interface ICameraLinks {
  /** Number of the ball that keeps the camera's own radius free. */
  readonly camera: number;

  /** Number of the ball that stands for a line of sight, as thick as the slack alone. */
  readonly sight: number;

  /** Number of the link that stands for everything at rest. */
  readonly world: number;

  /** Radius of the camera's ball with the slack, metres. */
  readonly reach: number;

  /** Metres by which a proof may leave a distance short. */
  readonly slack: number;

  /** Number of the first link of each body. Its further links follow in order. */
  readonly first: readonly number[];

  /** Every link with a solid, by the number of its body and its own number in the list. */
  readonly solids: readonly { readonly body: number; readonly link: number; readonly id: string }[];

  /** The prepared solids of the whole list. */
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
}
