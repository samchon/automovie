import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { EquineHobbleCueRow } from "./EquineHobbleCueRow";

/*
 * The hobbled equid's hops (`EquineHobbleCue.IHops`): in each hop the trunk
 * pitches nose-up about the hind hooves to unload the forehand and carries both
 * fores forward together on one path that rises with the pitched shoulders and
 * lifts over that, then each hind in turn takes the weight off itself and steps
 * up the same length, so the fores keep the separation they started with and
 * the strap is never drawn tighter.
 */
/**
 * Whether a stance cue is a hobbled hop.
 * @param cue The cue.
 * @returns Whether it is.
 */
export function ownsEquineHobbleRows(
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): cue is EquineHobbleCueRow {
  return cue.kind === "hops";
}
