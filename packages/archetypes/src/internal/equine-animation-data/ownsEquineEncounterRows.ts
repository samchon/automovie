import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/equine/AutoMovieArchetypeEquineEncounterCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";

/*
 * The encounter's stance rows: a rearing foreleg strike and a double-barrel
 * kick, each bringing hooves onto a point on the other horse.
 *
 * A strike pitches the trunk up about the hips by `STRIKE_PITCH` with both hind
 * hooves planted, folds the other foreleg and carries the striking hoof on a
 * lifted path to the struck point, its terminal bar turning to drive straight
 * into the surface along its inward normal, held there through the hold. A kick
 * pitches the trunk down about the shoulders by `KICK_PITCH` with both fore
 * hooves planted and carries each hind hoof to its own kicked point, their
 * terminal bars driving into the surface along its inward normal. An
 * unreachable point is refused by the stance's admission. The pitches are
 * authored.
 */
/**
 * Whether a stance cue is an encounter row.
 * @param cue The cue.
 * @returns Whether `plan` owns it.
 */
export function ownsEquineEncounterRows(
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): cue is AutoMovieArchetypeEquineEncounterCue.Row {
  return cue.kind === "strike" || cue.kind === "kick";
}
