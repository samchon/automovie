import type { IAutoMovieVector3 } from "@automovie/interface";
import { preparePlaceHumanHandSurface } from "../hand-placement/preparePlaceHumanHandSurface";

import type { IArm } from "./IArm";
import type { IPlace } from "./IPlace";

/**
 * The wrist of a hand laid on its place.
 */
export function prepareWrist(arm: IArm): (at: IPlace) => IAutoMovieVector3 {
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(arm.palm.point);
  return (at: IPlace): IAutoMovieVector3 => place(at.point, at.hand).point;
}
