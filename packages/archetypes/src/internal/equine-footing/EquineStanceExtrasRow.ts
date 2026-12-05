import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/AutoMovieArchetypeEquineLibertyCue";
import type { EquineHobbleCueRow as equineHobbleCueRow } from "../equine-equipment/EquineHobbleCueRow";

/*
 * The stance rows planned outside the stance's own file: the comfort rows, the
 * liberty cue poses, the encounter's strikes and kicks and the hobbled hops.
 */
/**
 * The stance rows of the comfort, liberty, encounter and hobble cues, which
 * the stance cue admits beside its own responses.
 */
export type EquineStanceExtrasRow =
  | AutoMovieArchetypeEquineComfortCue.Row
  | AutoMovieArchetypeEquineLibertyCue.Row
  | AutoMovieArchetypeEquineEncounterCue.Row
  | equineHobbleCueRow;
