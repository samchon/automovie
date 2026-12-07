import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClothCapsuleBounds } from "../IClothCapsuleBounds";

/** Read the capsule's certified envelope and the particle bounds at a key. */
export type IBoundsAt = (
  root: IAutoMovieRigidTransform,
  positions: readonly number[],
  origin: IAutoMovieVector3,
) => IClothCapsuleBounds | undefined;
