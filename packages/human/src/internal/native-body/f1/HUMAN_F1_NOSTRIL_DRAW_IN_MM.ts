/**
 * F1 specimen radial draw-in, mm, applied to the nostril cutter so the opening
 * widened by `HUMAN_F1_NOSTRIL_RIM_MM` matches the reference teardrop bore
 * without over-shrinking it.
 *
 * Provisional status: single-specimen calibrated scalar (`Own` / `ESTIMATE`);
 * future nasal models should derive cutter clearance from target alar-wall
 * thickness and blend radius rather than a fixed offset.
 */
export const HUMAN_F1_NOSTRIL_DRAW_IN_MM: number = 0.45;
