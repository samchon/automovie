import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";

/*
 * The comfort rows of the stance: the standing rest on a tipped hind hoof,
 * pawing, stamping, the cow-kick, the trunk shake and the camped-out stance.
 *
 * Each row follows the stance's shares and support rules (`EquineStanceRows`):
 * before a hoof leaves the floor the weight moves inside the other three
 * (`EquineStanceSupport.transfer`); every authored shift and turn is in the
 * horse's own heading. The rest locks one hind and tilts the hips about its hip
 * joint toward the resting side, setting the other hoof down on its toe with
 * its terminal bar turned past vertical, its lower end behind its upper, so
 * only the rim's front touches the floor (Equine posture ethogram, Animals
 * 2021; the stay apparatus). A shake rolls the trunk over four planted hooves
 * in whole cycles through its hold. Pawing, stamping and the cow-kick are
 * `EquineHoofRows`' and camping out `EquineCampOut`'s. Every row returns to its
 * start through its exit. All amplitudes are authored.
 */
/**
 * Whether a stance cue is a comfort row.
 * @param cue The cue.
 * @returns Whether `plan` owns it.
 */
export function ownsEquineComfortRows(
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): cue is AutoMovieArchetypeEquineComfortCue.Row {
  return (
    cue.kind === "rest" ||
    cue.kind === "paw" ||
    cue.kind === "stamp" ||
    cue.kind === "cowKick" ||
    cue.kind === "shake" ||
    cue.kind === "camp"
  );
}
