import type { IAirborneConstantShape } from "./IAirborneConstantShape";
import type { IAirborneNumericReading } from "./IAirborneNumericReading";

/*
 * The marks a native pure-history reader carries; absent on any other reader.
 */
export interface IAirborneNativeHistory {
  /*
   * Set by the factories of the pure histories.
   */
  readonly native?: true;

  /*
   * A fixed-shape history's tensor state.
   */
  readonly constantState?: IAirborneConstantShape;

  /*
   * A tabulated history's numeric reader: the issued instant where the second
   * already has one, otherwise the same numbers and factorisation without an
   * instant, or a newly issued instant where the tensor is not positive
   * definite. Counted as the query and factorisation an instant would make.
   */
  readonly numericReading?: (seconds: number) => IAirborneNumericReading;
}
