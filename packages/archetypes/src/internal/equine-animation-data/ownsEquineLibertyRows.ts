import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/equine/AutoMovieArchetypeEquineLibertyCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import { EQUINE_LIBERTY_CONSTANTS_KINDS } from "./EQUINE_LIBERTY_CONSTANTS_KINDS";

/*
 * The liberty cue poses as stance rows: the bow, the kneel and the sit.
 *
 * A knelt foreleg rests its carpus on the floor with the forearm upright and
 * the cannon and pastern lying back along the floor; the trunk pitches down
 * about the hips, in closed form, until the shoulder stands one forearm plus
 * `HUMERUS_DROP` of a humerus above the floor, so each humerus reaches its
 * elbow above the carpus. The bow kneels one foreleg and stretches the other
 * forward on its hoof to `STRETCH` of its length. The sit pitches the trunk up
 * about the shoulders, in closed form, until the hindquarters' rear rests on
 * the floor, the forelegs straight on their hooves the tail turned at its dock
 * to lie on the floor, and each hind leg tucked under it: the hock on the floor
 * under the hip, the stifle where the femur and tibia meet ahead of them, the
 * cannon and pastern lying forward along the floor. Every pose returns through
 * its exit; the hind hooves stay planted in the bow and kneel and the fore
 * hooves in the sit.
 */
/**
 * Whether a stance cue is a liberty row.
 * @param cue The cue.
 * @returns Whether `plan` owns it.
 */
export function ownsEquineLibertyRows(
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): cue is AutoMovieArchetypeEquineLibertyCue.Row {
  return EQUINE_LIBERTY_CONSTANTS_KINDS.has(cue.kind);
}
