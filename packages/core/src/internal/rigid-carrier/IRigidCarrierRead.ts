import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

export interface IRigidCarrierRead {
  /** The carrier's actual world placement at this film time. */
  readonly frame: IAutoMovieRigidTransform;
  /** A named material point in world space at the same film time. */
  point(id: string): IAutoMovieTransform;
}
