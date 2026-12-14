import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint as spatialFramePreparePoint } from "../motion-frame/spatial-frame/preparePoint";

/** Report the heights under the placed contacts in their original order. */
export function withResiduals(
  placement: IAutoMovieTransform,
  plane: IAutoMovieMotionGroundFit.IPlane,
  ground: IAutoMovieMotionGround,
  contacts: readonly IAutoMovieVector3[],
): IAutoMovieMotionGroundFit.IFit {
  const settled: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    spatialFramePreparePoint(placement, { x: 0, y: 0, z: 0 });
  return {
    placement,
    plane,
    residuals: contacts.map((contact: IAutoMovieVector3): number => {
      const placed: IAutoMovieVector3 = settled(contact);
      return ground.height(placed.x, placed.z) - placed.y;
    }),
  };
}
