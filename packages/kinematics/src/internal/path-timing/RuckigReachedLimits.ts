/** Saturation regime reached by a 7-phase Ruckig third-order profile (`pantor/ruckig@14c9814ff0` `include/ruckig/profile.hpp:31`, MIT). */
export type RuckigReachedLimits =
  | "ACC0_ACC1_VEL"
  | "VEL"
  | "ACC0"
  | "ACC1"
  | "ACC0_ACC1"
  | "ACC0_VEL"
  | "ACC1_VEL"
  | "NONE";
