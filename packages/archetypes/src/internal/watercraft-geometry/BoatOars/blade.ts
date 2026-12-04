import { BOAT_MODELS } from "../../../vehicles/constants/BOAT_MODELS";

import type { IBladeResult } from "./IBladeResult";
import { INBOARD } from "./INBOARD";
import { RATIO } from "./RATIO";

/**
 * A rowboat's blades: those of the read oar (`BOAT_MODELS.oars`) whose length
 * is nearest the oar Shaw and Tenney's rule gives the span, `RATIO` times the
 * inboard, half the span plus `INBOARD`.
 * Parameter span: The span between the oarlocks, metres, the boat's beam.
 * Returns: The blade's length and width, metres.
 */
export function blade(span: number): IBladeResult {
  const length: number = (span / 2 + INBOARD) * RATIO;
  const oar: (typeof BOAT_MODELS.oars)[number] = BOAT_MODELS.oars.reduce(
    (
      best: (typeof BOAT_MODELS.oars)[number],
      o: (typeof BOAT_MODELS.oars)[number],
    ): (typeof BOAT_MODELS.oars)[number] =>
      Math.abs(o.length - length) < Math.abs(best.length - length) ? o : best,
  );
  return { bladeLength: oar.bladeLength, bladeWidth: oar.bladeWidth };
}
