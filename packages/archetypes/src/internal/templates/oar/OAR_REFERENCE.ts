import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { OarDimension } from "./OarDimension";

export const OAR_REFERENCE: Readonly<Record<OarDimension, number>> = {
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
