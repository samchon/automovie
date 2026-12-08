import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";

import type { IFractureCapture } from "./IFractureCapture";

/** The effective floor for pieces with a shared vertical path. */
export interface IFractureSupport extends IFractureCapture {
  readonly floor: ReturnType<
    typeof AutoMovieEnginePhysicalProjectile.planeCollider
  >;
}
