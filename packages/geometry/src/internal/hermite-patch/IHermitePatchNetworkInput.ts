import type { IHermitePatchCurve } from "./IHermitePatchCurve";
import type { IHermitePatchFace } from "./IHermitePatchFace";

/** Input specification for a shared-boundary Hermite-Coons patch network. */
export interface IHermitePatchNetworkInput {
  readonly curves: readonly IHermitePatchCurve[];
  readonly patches: readonly IHermitePatchFace[];
  readonly parts: readonly string[];
}
