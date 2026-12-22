import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/** One foot's measured points, in the sole's frame unless stated otherwise. */
export interface IStanceFoot {
  /** The ankle joint's frame over a flat sole. */
  ankle: IAutoMovieRigidTransform;

  heel: IAutoMovieVector3;
  ball: IAutoMovieVector3;
  toe: IAutoMovieVector3;

  /** The foot's breadth, metres. */
  breadth: number;

  /** The hip joint of the same leg, from the root in the root's heading. */
  hip: IAutoMovieVector3;
}
