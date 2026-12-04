import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { BALLET_POSITIONS_PLIE } from "./BALLET_POSITIONS_PLIE";

/**
 * How far a plié lowers the hips, metres: the legs' length less the
 * hip-to-ankle span at the plié's knee.
 * Parameter body: The dancer's body.
 * Returns: Metres.
 */
export function balletPositionsDrop(body: IAutoMovieMotionHumanBody): number {
  const a: number = body.measure.thigh;
  const b: number = body.measure.shank;
  const k: number = (BALLET_POSITIONS_PLIE * Math.PI) / 180;
  return a + b - Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(k));
}
