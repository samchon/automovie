import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";

/**
 * A wooden canoe paddle's sizes that the read maker does not publish, metres,
 * where its author states none. Every figure is an estimate.
 */
export const CANOE_PADDLE_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeCanoePaddle.Dimension, number>>
> = {
  gripSetback: 0.24,
  shaftDiameter: 0.031,
  gripLength: 0.14,
  topGripLength: 0.11,
  topGripDiameter: 0.034,
  bladeThickness: 0.009,
  bladeRidge: 0.003,
};
