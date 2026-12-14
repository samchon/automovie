import type { IAutoMovieQuaternion } from "@automovie/interface";

import { identity } from "../../rotation/quaternion";

/** Twist `swingTwist` gives where the projection vanishes: the identity. */
export const IDENTITY_TWIST: IAutoMovieQuaternion =
  identity();
