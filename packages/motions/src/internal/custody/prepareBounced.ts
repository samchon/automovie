import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanCustodyReboundBall } from "../prop-custody/IHumanCustodyReboundBall";
import { prepareHumanCustodyReboundBall } from "../prop-custody/prepareHumanCustodyReboundBall";

/**
 * A launched ball's bounce as the performance resolves it: its origin's
 * height above its underside at the release, its friction on the surface and
 * its gyration (`HumanPropOutcome`: a uniform solid's 2/5 when it declares
 * none).
 */
export function prepareBounced(
  body: IAutoMovieMotionHumanProp["body"],
  sphere: IAutoMovieMotionPropLaunch.ISphere,
): (frame: IAutoMovieRigidTransform) => IHumanCustodyReboundBall {
  const ball: (lift: number) => IHumanCustodyReboundBall =
    prepareHumanCustodyReboundBall(body, sphere);
  return (frame: IAutoMovieRigidTransform): IHumanCustodyReboundBall =>
    ball(
      sphere.radius - AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre).y,
    );
}
