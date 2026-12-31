import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { OarPartDimension } from "./OarPartDimension";

/**
 * The reference oar: a spruce scull whose inboard length is 0.7 m and whose
 * length is 25/7 of it; the loom and handle are those of Fyne Boat Kits and
 * Angus Rowboats, and the rest is estimated.
 */
export const OAR_REFERENCE: Readonly<Record<OarPartDimension, number>> = {
  oarLength: 2.5,
  oarInboard: 0.7,
  loom: 0.044,
  lockBar: 0.008,
  lockShank: 0.012,
  lockRise: 0.06,
  gripLength: 0.12,
  gripDiameter: 1.25 * AutoMovieArchetypeUnits.INCH,
  bladeLength: 0.75,
  bladeWidth: 0.14,
  bladeThickness: 0.012,
  oarSweep: 70,
  oarRest: 0,
  oarLower: 0,
  oarRaise: 90,
};
