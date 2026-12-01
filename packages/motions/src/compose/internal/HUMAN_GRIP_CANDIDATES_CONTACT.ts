import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * The grasps a hand may take an affordance by: the family a grasp search
 * ranks, each candidate admitted only where the hand's closure on the object
 * ends clear of it (Miller and Allen 2004, IEEE Robot. Autom. Mag. 11(4):110:
 * the grasps that collide with the object are rejected).
 *
 * - Turns about the wrapped axis, by the affordance's symmetry: a `round`
 *   part every 15 degrees, `half` 0 and 180, `none` 0 (`TURNS`).
 * - Tilts about the approach: a `round` part in a `power` grip from 0 to the
 *   palm's own diagonal the part lies along, from the hypothenar to the web
 *   between the thumb and the index finger (Napier 1956; Young 2003, J. Anat.
 *   202:165; `humanGraspHandOblique`), every 15 degrees and the diagonal
 *   itself; 0 otherwise. Every tilt is a candidate from the start. A straight
 *   bar (a declared `length`) may be taken end for end, a half turn about the
 *   approach that keeps the palm on the same face. Its tilts are the declared
 *   end's, and the other end's tilts are kept apart (`other`), searched only
 *   where no grasp of the declared end is admitted, as GraspIt's planner
 *   widens its search only when the ranked grasps fail
 *   (`motionHumanGripChoice`).
 * - `closed`: the closure (`closeHumanGrip`) at a candidate's wrist, or
 *   `null` where a closing digit ends deeper in the object than `CONTACT`; the
 *   wrapped part's line in the closed hand's rest frame, so a freedom about
 *   the part turns about the line the hand actually holds.
 *
 * Its records stay inside the private layer: no public command returns them.
 */

/* How deep a closing digit may end in the object, metres: the arm solver's tolerance. */
export const HUMAN_GRIP_CANDIDATES_CONTACT: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
