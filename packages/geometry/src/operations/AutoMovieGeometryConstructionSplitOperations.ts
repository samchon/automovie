import { basisConstructionSplitCompose as internalBasisConstructionSplitCompose } from "../internal/construction-split/basisConstructionSplitCompose";
import { createConstructionSplitSeam as internalCreateConstructionSplitSeam } from "../internal/construction-split/createConstructionSplitSeam";
import { cutConstructionSplitCompose as internalCutConstructionSplitCompose } from "../internal/construction-split/cutConstructionSplitCompose";
import { deriveConstructionSplitCompose as internalDeriveConstructionSplitCompose } from "../internal/construction-split/deriveConstructionSplitCompose";
import { planeConstructionSplitCompose as internalPlaneConstructionSplitCompose } from "../internal/construction-split/planeConstructionSplitCompose";
import { railAtConstructionSplitBand as internalRailAtConstructionSplitBand } from "../internal/construction-split/railAtConstructionSplitBand";
import { straightConstructionSplitSeam as internalStraightConstructionSplitSeam } from "../internal/construction-split/straightConstructionSplitSeam";

/** Shared construction split operations. */
export namespace AutoMovieGeometryConstructionSplitOperations {
  export const basisConstructionSplitCompose = internalBasisConstructionSplitCompose;
  export const createConstructionSplitSeam = internalCreateConstructionSplitSeam;
  export const cutConstructionSplitCompose = internalCutConstructionSplitCompose;
  export const deriveConstructionSplitCompose = internalDeriveConstructionSplitCompose;
  export const planeConstructionSplitCompose = internalPlaneConstructionSplitCompose;
  export const railAtConstructionSplitBand = internalRailAtConstructionSplitBand;
  export const straightConstructionSplitSeam = internalStraightConstructionSplitSeam;
}
