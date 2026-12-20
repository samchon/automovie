import { bendConstructionPortLoop as internalBendConstructionPortLoop } from "../internal/construction-port/bendConstructionPortLoop";
import { constantConstructionPortField as internalConstantConstructionPortField } from "../internal/construction-port/constantConstructionPortField";
import { constructionPortAddress as internalConstructionPortAddress } from "../internal/construction-port/constructionPortAddress";
import { correspondenceConstructionPortCurve as internalCorrespondenceConstructionPortCurve } from "../internal/construction-port/correspondenceConstructionPortCurve";
import { curveConstructionPortCurve as internalCurveConstructionPortCurve } from "../internal/construction-port/curveConstructionPortCurve";
import { periodicConstructionPortField as internalPeriodicConstructionPortField } from "../internal/construction-port/periodicConstructionPortField";

/** Shared construction port operations. */
export namespace AutoMovieGeometryConstructionPortOperations {
  export const bendConstructionPortLoop = internalBendConstructionPortLoop;
  export const constantConstructionPortField = internalConstantConstructionPortField;
  export const constructionPortAddress = internalConstructionPortAddress;
  export const correspondenceConstructionPortCurve = internalCorrespondenceConstructionPortCurve;
  export const curveConstructionPortCurve = internalCurveConstructionPortCurve;
  export const periodicConstructionPortField = internalPeriodicConstructionPortField;
}
