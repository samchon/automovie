import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";

/**
 * A touring paddle's sizes that the read maker does not publish, metres and
 * degrees, where its author states none. Every figure is an estimate.
 */
export const KAYAK_PADDLE_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeKayakPaddle.Dimension, number>>
> = {
  gripSpacing: 0.54,
  shaftDiameter: 0.029,
  gripLength: 0.15,
  bladeThickness: 0.009,
  bladeRidge: 0.011,
  ferruleLength: 0.09,
  featherTurn: 90,
};
