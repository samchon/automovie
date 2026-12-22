import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";

/**
 * One authored household can for display and for callers without a measured
 * specimen. No product was measured for it; every figure is an authored choice.
 */
export const WATERING_CAN_REFERENCE: Readonly<
  Record<AutoMovieArchetypeWateringCan.Dimension, number>
> = {
  bodyDiameter: 0.2,
  bodyHeight: 0.22,
  wallThickness: 0.003,
  fillDiameter: 0.09,
  spoutRootHeight: 0.04,
  spoutRise: 0.15,
  spoutReach: 0.2,
  spoutLength: 0.25,
  spoutRootDiameter: 0.04,
  spoutTipDiameter: 0.018,
  roseDiameter: 0.065,
  roseLength: 0.035,
  handleDiameter: 0.022,
  rearHandleReach: 0.06,
  rearHandleTop: 0.18,
  rearHandleBottom: 0.05,
  topHandleRise: 0.08,
  topHandleSpan: 0.16,
  mass: 0.55,
};
