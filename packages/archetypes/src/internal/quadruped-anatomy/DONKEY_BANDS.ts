import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { DONKEY_VERACRUZ_SOURCE } from "./DONKEY_VERACRUZ_SOURCE";

/**
 * The band of each dimension a donkey draws: its height over the weighed
 * sample's range, and the horse's tack and tempo, which the rider's hand and
 * foot and the gait's spread set, not the donkey's size.
 */
export const DONKEY_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieArchetypeBand>>
> = {
  withersHeight: AutoMovieArchetypeBand.metres(
    0.93,
    1.27,
    DONKEY_VERACRUZ_SOURCE,
  ),
  stirrupDrop: HORSE_BANDS.stirrupDrop,
  stirrupWidth: HORSE_BANDS.stirrupWidth,
  tempo: HORSE_BANDS.tempo,
  breechingDrop: HORSE_BANDS.breechingDrop,
};
