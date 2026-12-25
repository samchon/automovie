import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";

/**
 * A racing double's sizes that the read shell and scull do not publish, metres,
 * kilograms and degrees, where its author states none. Every figure is an
 * estimate.
 *
 * `hullMass` is the least a double may weigh in a race, which builders aim at,
 * and no shell's own weight. `workHeight` lies between the 0.14 and 0.18 m of a
 * sculling shell, whose one side stands 1 to 2 cm higher so that the crossing
 * handles pass one over the other (Nolte, Rowing Faster, 2nd ed., 2011, rigging;
 * FISA rigging charts).
 */
export const DOUBLE_SCULL_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeDoubleScull.Dimension, number>>
> = {
  hullMass: 27,
  rim: 0.13,
  draft: 0.14,
  wall: 0.009,
  finDepth: 0.08,
  finLength: 0.13,
  bowAhead: 0.83,
  strokeAstern: 0.96,
  seatHeight: 0.16,
  seatDepth: 0.24,
  seatWidth: 0.29,
  slideTravel: 0.48,
  plateWidth: 0.11,
  plateDepth: 0.26,
  plateTilt: 37,
  plateSpacing: 0.134,
  heelAstern: 0.36,
  heelDrop: 0.18,
  span: 1.59,
  workHeight: 0.165,
  workStep: 0.015,
  lockAstern: 0.035,
  handleStep: 0.046,
  oarInboard: 0.88,
  loom: 0.038,
  gripLength: 0.115,
  gripDiameter: 0.034,
  bladeLength: 0.44,
  bladeWidth: 0.22,
  bladeThickness: 0.012,
  oarSweep: 60,
  oarRaise: 15,
  oarLower: 20,
};
