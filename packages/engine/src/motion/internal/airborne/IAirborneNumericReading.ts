import type { IAirborneFactorReading } from "./IAirborneFactorReading";
import type { IAirborneInstantReading } from "./IAirborneInstantReading";

/*
 * A tabulated history's numeric reading of a second, for a defect that needs
 * only the tensor's factorisation and the relative momentum: the issued
 * instant where the second already has one, otherwise the same numbers and
 * factorisation without an instant.
 */
export type IAirborneNumericReading =
  | IAirborneFactorReading
  | IAirborneInstantReading;
