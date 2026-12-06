import { HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS } from "./HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS";

/** The border's height over the floor at the web ring (the region's first knot), foot lengths. */
export function humanFootLateralForefootRingHeight(): number {
  return HUMAN_FOOT_LATERAL_FOREFOOT_KNOTS[0]![3];
}
