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
   * Ends of curves within a billionth of the network's extent are one physical
   * vertex. The four sides of a patch must meet at its corners within the same
   * distance.
   *
   * @returns Triangle mesh watertight over its physical vertices, per-vertex
   *   owners/charts/physical IDs, cross-seam angle diagnostics, and
   *   deterministic evaluation counts.
   * @throws RangeError for a curve of fewer than two samples, unequal tangent
   *   counts, an unknown curve, opposite sides of unequal sample counts, sides
   *   that do not meet or coordinates beyond the representable range.
   */
  export function evaluate(input: IInput): IMesh {
    return evaluateHermitePatchNetwork(input);
  }
}
