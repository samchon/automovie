import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

import type { IGltfPerspective } from "./IGltfPerspective";

/** Rectilinear camera looking down the node's negative Z axis. */
export interface IGltfCamera {
  /** Projection kind. */
  readonly type: "perspective";
  /** Pinhole parameters independent of the node placement. */
  readonly perspective: IGltfPerspective;
  /** Display-only framing for recipients that can apply the crop explicitly. */
  readonly extras?: Record<"crop", IAutoMovieDeliveryCrop>;
}
