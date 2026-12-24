import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Where a part touches a flat board that is pressed against it. */
export interface IRestingFace {
  /** `+Y` points out of the part and `+Z` ahead. The origin is the middle of the face. */
  readonly frame: IAutoMovieRigidTransform;

  /** Width of the whole part along `+X`, metres. */
  readonly width: number;

  /** Length of the face along `+Z`, metres. */
  readonly length: number;
}
