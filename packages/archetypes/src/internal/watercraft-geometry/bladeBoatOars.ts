import { BOAT_MODELS } from "./BOAT_MODELS";

import type { IBoatOarsBladeResult } from "./IBoatOarsBladeResult";
import { BOAT_OARS_INBOARD } from "./BOAT_OARS_INBOARD";
import { BOAT_OARS_RATIO } from "./BOAT_OARS_RATIO";

/**
 * A rowboat's blades: those of the read oar (`BOAT_MODELS.oars`) whose length
 * is nearest the oar Shaw and Tenney's rule gives the span, `RATIO` times the
 * inboard, half the span plus `INBOARD`.
 * Parameter span: The span between the oarlocks, metres, the boat's beam.
 * Returns: The blade's length and width, metres.
 */
export function bladeBoatOars(span: number): IBoatOarsBladeResult {
  const length: number = (span / 2 + BOAT_OARS_INBOARD) * BOAT_OARS_RATIO;
  const oar: (typeof BOAT_MODELS.oars)[number] = BOAT_MODELS.oars.reduce(
    (
      best: (typeof BOAT_MODELS.oars)[number],
      o: (typeof BOAT_MODELS.oars)[number],
    ): (typeof BOAT_MODELS.oars)[number] =>
      Math.abs(o.length - length) < Math.abs(best.length - length) ? o : best,
  );
  return { bladeLength: oar.bladeLength, bladeWidth: oar.bladeWidth };
}
