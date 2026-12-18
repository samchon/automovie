import type {
  IAutoMovieGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";

/** What bounds are measured of: solids and drawn surfaces, each in its frame. */
export interface IModelBounded {
  /** The solids with their frames in the measured space. */
  readonly solids: Iterable<readonly [IModelSolid, IAutoMovieRigidTransform]>;

  /** The drawn surfaces with their frames in the measured space. */
  readonly drawn: Iterable<
    readonly [IAutoMovieGeometry, IAutoMovieRigidTransform]
  >;
}
