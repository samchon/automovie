import { HUMAN_LEG_MASS_PRIOR_SHANK } from "../../../internal/leg/leg-mass-prior/HUMAN_LEG_MASS_PRIOR_SHANK";
import { HUMAN_LEG_MASS_PRIOR_THIGH } from "../../../internal/leg/leg-mass-prior/HUMAN_LEG_MASS_PRIOR_THIGH";
import { humanLegMassPriorOffset } from "../../../internal/leg/leg-mass-prior/humanLegMassPriorOffset";

/**
 * Where the leg's mass stands about its bone: at each station share of a
 * segment, the share of the section's front-to-back depth that lies ahead of
 * the bone's line, the front share. A shape prior in normalized part
 * coordinates, shared by every person.
 *
 * Direction from cross-sectional anatomy (Gray 1918): the quadriceps stand
 * ahead of the femur and the hamstrings behind it, with the adductors medial,
 * so the thigh's mass lies a little ahead of its bone; the gastrocnemius and
 * soleus stand behind the tibia, whose anterior border is subcutaneous, so the
 * shank's mass lies well behind its bone and comes forward toward the ankle,
 * where the calf's bellies give way to their tendon.
 *
 * The means of MakeHuman's average woman and man
 * (`src/executable/convertHumanBodyShape.ts`): level sections against the
 * straight lines of their hip, knee and ankle joints,
 * `q = (front - boneX) / (front - back)`. The top of the thigh lies above the
 * crotch and carries no section. Transferring `q` from a level section to the
 * bone-normal one is a placement proxy.
 */
export namespace AutoMovieHumanLegMassPrior {
  /** The thigh's rows, hip to knee. */
  export const THIGH = HUMAN_LEG_MASS_PRIOR_THIGH;

  /** The shank's rows, knee to ankle. */
  export const SHANK = HUMAN_LEG_MASS_PRIOR_SHANK;

  /**
   * The section's centre's offset ahead of the bone: with the section reaching
   * `ahead` in front of its centre and `behind` it, the bone stands where the
   * front share of the depth lies ahead of it.
   *
   * @param front The front share.
   * @param ahead Reach of the section in front of its centre, mm.
   * @param behind Reach of the section behind its centre, mm.
   * @returns The centre's offset ahead of the bone, mm.
   */
  export function offset(front: number, ahead: number, behind: number): number {
    return humanLegMassPriorOffset(front, ahead, behind);
  }
}
