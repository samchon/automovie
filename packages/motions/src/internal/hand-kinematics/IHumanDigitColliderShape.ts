import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanBall } from "../ball-play/IHumanBall";

interface IDigitShape {
  sphere: (pose: IAutoMovieRigidTransform) => IHumanBall;
  distance: (
    pose: IAutoMovieRigidTransform,
  ) => AutoMovieEnginePhysics.ISegmentDistance;
}

export type { IDigitShape as IHumanDigitColliderShape };
