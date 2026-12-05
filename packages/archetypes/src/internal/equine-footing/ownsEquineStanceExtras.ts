import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { ownsEquineComfortRows as equineComfortRowsOwns } from "../equine-animation-data/ownsEquineComfortRows";
import { ownsEquineEncounterRows as equineEncounterRowsOwns } from "../equine-animation-data/ownsEquineEncounterRows";
import { ownsEquineHobbleRows as equineHobbleRowsOwns } from "../equine-equipment/ownsEquineHobbleRows";
import { ownsEquineLibertyRows as equineLibertyRowsOwns } from "../equine-animation-data/ownsEquineLibertyRows";

import type { EquineStanceExtrasRow } from "./EquineStanceExtrasRow";

/**
 * Whether a stance cue is planned here.
 * Parameter cue: The cue.
 * Returns: Whether `plan` owns it.
 */
export function ownsEquineStanceExtras(cue: AutoMovieArchetypeEquineStanceCue.Cue): cue is EquineStanceExtrasRow {
  return (
    equineComfortRowsOwns(cue) ||
    equineLibertyRowsOwns(cue) ||
    equineEncounterRowsOwns(cue) ||
    equineHobbleRowsOwns(cue)
  );
}
