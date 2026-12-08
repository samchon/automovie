import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A foothold mount's prop reader, start, release and bearing seconds. */
export interface IPart {
  /**
   * The reader of the prop's affordance, at a film second and the rotation
   * that stands for a frame without one.
   */
  at: (
    film: number,
    fallback: IAutoMovieQuaternion,
  ) => IAutoMovieRigidTransform | undefined;

  /**
   * The foothold where the mount starts, world metres.
   */
  position: IAutoMovieVector3;

  /**
   * The inverse rotation of the starting foothold.
   */
  inverse: IAutoMovieQuaternion;

  /**
   * Whether the free approach starts in a world floor plant.
   */
  fromFloor: boolean;

  /**
   * The second the foot leaves its starting support.
   */
  release: number;

  /**
   * The second the foot lands on the foothold.
   */
  bearing: number;
}
