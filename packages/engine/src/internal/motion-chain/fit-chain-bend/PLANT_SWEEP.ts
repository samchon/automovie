import type { ISweepPlane } from "./ISweepPlane";
import { PLANT_SWEEP_SEGMENTS } from "./PLANT_SWEEP_SEGMENTS";

/**
 * Each plane's angle around the reach axis, radians.
 */
export const PLANT_SWEEP: readonly ISweepPlane[] = Array.from(
  { length: PLANT_SWEEP_SEGMENTS },
  (_: unknown, index: number): ISweepPlane => {
    const angle: number = (2 * Math.PI * index) / PLANT_SWEEP_SEGMENTS;
    return { angle, cosine: Math.cos(angle), sine: Math.sin(angle) };
  },
);
