import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/AutoMovieArchetypeEquineLibertyCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { EquineBodyPose } from "../equine-body-placement/EquineBodyPose";
import { EquineComfortRows } from "../equine-animation-data/EquineComfortRows";
import { EquineEncounterRows } from "../equine-animation-data/EquineEncounterRows";
import type { EquineHobbleCue } from "../equine-equipment/EquineHobbleCue";
import { EquineHobbleRows } from "../equine-equipment/EquineHobbleRows";
import { EquineLibertyRows } from "../equine-animation-data/EquineLibertyRows";
import type { EquineStanceRows } from "./EquineStanceRows";

/*
 * The stance rows planned outside the stance's own file: the comfort rows, the
 * liberty cue poses, the encounter's strikes and kicks and the hobbled hops.
 */
export namespace EquineStanceExtras {
  /**
   * The stance rows of the comfort, liberty, encounter and hobble cues, which
   * the stance cue admits beside its own responses.
   */
  export type Row =
    | AutoMovieArchetypeEquineComfortCue.Row
    | AutoMovieArchetypeEquineLibertyCue.Row
    | AutoMovieArchetypeEquineEncounterCue.Row
    | EquineHobbleCue.Row;

  /*
   * Whether a stance cue is planned here.
   * Parameter cue: The cue.
   * Returns: Whether `plan` owns it.
   */
  export function owns(cue: AutoMovieArchetypeEquineStanceCue.Cue): cue is Row {
    return (
      EquineComfortRows.owns(cue) ||
      EquineLibertyRows.owns(cue) ||
      EquineEncounterRows.owns(cue) ||
      EquineHobbleRows.owns(cue)
    );
  }

  /*
   * Plan one row from a state through its family.
   * Parameter body: The prepared solver.
   * Parameter start: The state it starts from.
   * Parameter cue: The row.
   * Returns: Its plan.
   */
  export function plan<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: Row,
  ): EquineStanceRows.IPlan {
    if (EquineComfortRows.owns(cue))
      return EquineComfortRows.plan(body, start, cue);
    if (EquineLibertyRows.owns(cue))
      return EquineLibertyRows.plan(body, start, cue);
    if (EquineHobbleRows.owns(cue))
      return EquineHobbleRows.plan(body, start, cue);
    return EquineEncounterRows.plan(body, start, cue);
  }
}
