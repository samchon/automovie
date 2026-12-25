/**
 * How far a heavy bag turns at its hook where the author states nothing,
 * degrees: level with the hook to any side, and half a turn round itself either
 * way. Both are estimated.
 */
export const HEAVY_BAG_REFERENCE: Readonly<Record<"swingTravel" | "twistTravel", number>> = {
  swingTravel: 90,
  twistTravel: 180,
};
