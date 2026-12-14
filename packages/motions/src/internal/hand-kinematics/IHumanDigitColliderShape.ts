import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanBall } from "../ball-play/IHumanBall";

interface IDigitShape {
  sphere: (pose: IAutoMovieRigidTransform) => IHumanBall;
  distance: (
    pose: IAutoMovieRigidTransform,
  ) => AutoMovieCorePhysics.SegmentDistance;
}

export type { IDigitShape as IHumanDigitColliderShape };
