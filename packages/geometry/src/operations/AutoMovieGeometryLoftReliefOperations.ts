import { basis as internalBasis } from "../internal/loft/engineLoftRelief/basis";
import { bearing as internalBearing } from "../internal/loft/engineLoftRelief/bearing";
import { direction as internalDirection } from "../internal/loft/engineLoftRelief/direction";
import { height as internalHeight } from "../internal/loft/engineLoftRelief/height";
import { jet as internalJet } from "../internal/loft/engineLoftRelief/jet";
import { second as internalSecond } from "../internal/loft/engineLoftRelief/second";
import { width as internalWidth } from "../internal/loft/engineLoftRelief/width";

/** Shared loft relief operations. */
export namespace AutoMovieGeometryLoftReliefOperations {
  export const basis = internalBasis;
  export const bearing = internalBearing;
  export const direction = internalDirection;
  export const height = internalHeight;
  export const jet = internalJet;
  export const second = internalSecond;
  export const width = internalWidth;
}
