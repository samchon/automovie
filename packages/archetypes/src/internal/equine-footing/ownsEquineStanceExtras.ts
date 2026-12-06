import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { ownsEquineComfortRows } from "../equine-animation-data/ownsEquineComfortRows";
import { ownsEquineEncounterRows } from "../equine-animation-data/ownsEquineEncounterRows";
import { ownsEquineLibertyRows } from "../equine-animation-data/ownsEquineLibertyRows";
import { ownsEquineHobbleRows } from "../equine-equipment/ownsEquineHobbleRows";

import type { EquineStanceExtrasRow } from "./EquineStanceExtrasRow";

/**
 * Whether a stance cue is planned by `planEquineStanceExtras`.
 * @param cue The cue.
 * @returns Whether a comfort, liberty, encounter or hobble row owns it.
 */
export function ownsEquineStanceExtras(
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): cue is EquineStanceExtrasRow {
  return (
    ownsEquineComfortRows(cue) ||
    ownsEquineLibertyRows(cue) ||
    ownsEquineEncounterRows(cue) ||
    ownsEquineHobbleRows(cue)
  );
}
