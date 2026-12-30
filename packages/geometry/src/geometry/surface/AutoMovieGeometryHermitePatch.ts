import type { IHermitePatchCurve } from "../../internal/hermite-patch/IHermitePatchCurve";
import type { IHermitePatchFace } from "../../internal/hermite-patch/IHermitePatchFace";
import type { IHermitePatchNetworkInput } from "../../internal/hermite-patch/IHermitePatchNetworkInput";
import type { IHermitePatchNetworkMesh } from "../../internal/hermite-patch/IHermitePatchNetworkMesh";
import type { IHermitePatchSide } from "../../internal/hermite-patch/IHermitePatchSide";
import { evaluateHermitePatchNetwork } from "../../internal/hermite-patch/evaluateHermitePatchNetwork";

/** Evaluate four-sided bicubic Hermite-Coons patch networks over shared border curves. */
export namespace AutoMovieGeometryHermitePatch {
  export type ICurve = IHermitePatchCurve;
  export type ISide = IHermitePatchSide;
  export type IPatch = IHermitePatchFace;
  export type IInput = IHermitePatchNetworkInput;
  export type IMesh = IHermitePatchNetworkMesh;

  /**
   * Evaluate every patch on its shared boundary curves and transverse derivatives.
   *
   * @returns Watertight triangle mesh, per-vertex owners/charts/physical IDs,
   *   cross-seam angle diagnostics, and deterministic evaluation counts.
   */
  export function evaluate(input: IInput): IMesh {
    return evaluateHermitePatchNetwork(input);
  }
}
