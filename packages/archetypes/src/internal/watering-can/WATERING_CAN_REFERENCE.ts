import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";

/**
 * One authored household can for display and for callers without a measured
 * specimen, its spout ending above the cover so that a full can does not run
 * out. No product was measured for it; every figure is an authored choice.
 */
export const WATERING_CAN_REFERENCE: Readonly<
  Record<AutoMovieArchetypeWateringCan.AuthoredDimension, number>
> = {
  bodyDiameter: 0.2,
  bodyHeight: 0.22,
  wallThickness: 0.003,
  fillDiameter: 0.09,
  spoutRootHeight: 0.05,
  spoutRise: 0.2,
  spoutReach: 0.22,
  spoutRootDiameter: 0.045,
  spoutTipDiameter: 0.018,
  roseDiameter: 0.065,
  roseLength: 0.035,
  handleDiameter: 0.022,
  rearHandleReach: 0.06,
  rearHandleTop: 0.19,
  rearHandleBottom: 0.04,
  topHandleRise: 0.08,
  topHandleSpan: 0.16,
  gripLength: 0.085,
  gripClearance: 0.035,
  mass: 0.55,
};
