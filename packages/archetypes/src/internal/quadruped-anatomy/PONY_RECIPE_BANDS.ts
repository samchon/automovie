import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";

/**
 * The band of each dimension a pony draws: the horse's tack and tempo, which
 * the rider's hand and foot and the gait's spread set, not the pony's size;
 * its height is its breed's (`MEASURES`).
 */
export const PONY_RECIPE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieArchetypeBand>>
> = {
  stirrupDrop: HORSE_BANDS.stirrupDrop,
  stirrupWidth: HORSE_BANDS.stirrupWidth,
  tempo: HORSE_BANDS.tempo,
  breechingDrop: HORSE_BANDS.breechingDrop,
};
