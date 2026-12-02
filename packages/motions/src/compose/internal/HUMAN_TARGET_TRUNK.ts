import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Where an action is directed: a target resolved to a place, and a place turned
 * into a hand's or a foot's goal.
 *
 * Every directed action works with no target. A place is a point with the
 * outward normal of whatever is there, and it says whether anything is there: a
 * person, a prop, the performer's own body and a point given with a normal are
 * solid; a bare point, the virtual opponent of `none` and the default place are
 * not. An action without a target (absent, or `none` with neither a line nor a
 * range) takes its own default place, stated in the performer's proportions,
 * and performs the same movement in the air: a punch extends to it, a handshake
 * offers the hand there, a pick up closes the hand on nothing. A law reads
 * `solid` to decide what only a real thing allows (a contact window, a grip,
 * the aimed movement time) and never branches on the target's kind.
 */

/*
 * The bones a posture places without solving a limb (`resolveHumanTrunk`): a
 * region of the performer's own body is read on the posture only on these;
 * one on any other bone rides a limb not solved yet.
 */
export function isHumanTargetTrunk(bone: AutoMovieHumanoidBone): boolean {
  switch (bone) {
    case "hips":
    case "spine":
    case "chest":
    case "upperChest":
    case "neck":
    case "head":
    case "leftEye":
    case "rightEye":
    case "jaw":
    case "leftShoulder":
    case "rightShoulder":
      return true;
    default:
      return false;
  }
}
