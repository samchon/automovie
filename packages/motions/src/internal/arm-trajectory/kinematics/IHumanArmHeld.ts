import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An object the hand holds, prepared once for every frame of a problem: its
 * collider in the hand's frame, and the probes and reach that collider adds to
 * the hand's.
 */
export interface IHumanArmHeld {
  /**
   * The held collider in the hand's frame: the offset of the object from the
   * hand, fixed when the grip closed, and the object's shapes.
   */
  collider: IAutoMovieMotionHumanColliders.IFramed;

  /**
   * The corners of its shapes in the hand's frame, metres.
   */
  probes: readonly IAutoMovieVector3[];

  /**
   * The farthest reach of its shapes' bounding spheres from the hand's joint,
   * metres.
   */
  far: number;
}
