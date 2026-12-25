import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

import type { IGltfOrthographic } from "./IGltfOrthographic";
import type { IGltfPerspective } from "./IGltfPerspective";

/** Rectilinear camera looking down the node's negative Z axis. */
export type IGltfCamera = IGltfCamera.IPerspective | IGltfCamera.IOrthographic;
export namespace IGltfCamera {
  /** Lines meet in the eye. */
  export interface IPerspective extends IBase {
    /** Projection kind. */
    readonly type: "perspective";
    /** Pinhole parameters independent of the node placement. */
    readonly perspective: IGltfPerspective;
  }

  /** Lines run side by side. */
  export interface IOrthographic extends IBase {
    /** Projection kind. */
    readonly type: "orthographic";
    /** Extent parameters independent of the node placement. */
    readonly orthographic: IGltfOrthographic;
  }

  /** What every camera may carry. */
  export interface IBase {
    /** Display-only framing for recipients that can apply the crop explicitly. */
    readonly extras?: Record<"crop", IAutoMovieDeliveryCrop> | undefined;
  }
}
