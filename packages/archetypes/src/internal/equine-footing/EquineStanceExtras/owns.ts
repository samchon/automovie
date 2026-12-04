import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import { owns as equineComfortRowsOwns } from "../../equine-animation-data/EquineComfortRows";
import { owns as equineEncounterRowsOwns } from "../../equine-animation-data/EquineEncounterRows";
import { owns as equineHobbleRowsOwns } from "../../equine-equipment/EquineHobbleRows";
import { owns as equineLibertyRowsOwns } from "../../equine-animation-data/EquineLibertyRows";

import type { Row } from "./Row";

/**
 * Whether a stance cue is planned here.
 * Parameter cue: The cue.
 * Returns: Whether `plan` owns it.
 */
export function owns(cue: AutoMovieArchetypeEquineStanceCue.Cue): cue is Row {
  return (
    equineComfortRowsOwns(cue) ||
    equineLibertyRowsOwns(cue) ||
    equineEncounterRowsOwns(cue) ||
    equineHobbleRowsOwns(cue)
  );
}
