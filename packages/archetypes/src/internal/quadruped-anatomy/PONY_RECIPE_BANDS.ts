import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";

/**
 * The band of each dimension a pony draws: the horse's tack, which the rider's
 * hand and foot set, not the pony's size; its height is its breed's
 * (`MEASURES`).
 */
export const PONY_RECIPE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieModelBand>>
> = {
  stirrupDrop: HORSE_BANDS.stirrupDrop,
  stirrupWidth: HORSE_BANDS.stirrupWidth,
  breechingDrop: HORSE_BANDS.breechingDrop,
};
