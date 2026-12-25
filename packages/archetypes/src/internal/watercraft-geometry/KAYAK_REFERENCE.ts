import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";

/**
 * A touring kayak's sizes that the read catalogue does not publish, metres and
 * degrees, where its author states none. Every figure is an estimate.
 */
export const KAYAK_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeKayak.Dimension, number>>
> = {
  draft: 0.14,
  wall: 0.012,
  coaming: 0.024,
  seatDepth: 0.32,
  seatHeight: 0.094,
  seatAstern: 0.29,
  backHeight: 0.147,
  footAhead: 0.53,
  footHeight: 0.125,
  footTravel: 0.2,
  plateWidth: 0.105,
  plateHeight: 0.21,
  plateTilt: 70,
};
