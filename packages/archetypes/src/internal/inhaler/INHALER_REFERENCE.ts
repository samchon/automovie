import type { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";

/**
 * What an inhaler measures where its author says nothing, metres. No source
 * gives how far the canister goes down, so `travel` is estimated.
 *
 * @reference Royal College of Physicians and Surgeons of Glasgow, Salbutamol
 *   inhaler, 2017/1.19, https://heritage.rcpsg.ac.uk/items/show/1008: 7.5 x 4 x 2.5
 *   cm
 */
export const INHALER_REFERENCE = {
  height: 0.075,
  reach: 0.04,
  width: 0.025,
  travel: 0.003,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeInhaler.Dimension, number>>
>;
