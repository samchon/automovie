import type { IAutoMovieResolvedBones } from "../../../../pose/IAutoMovieResolvedBones";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanActionContext } from "../../action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanDominance } from "../../authoring/IAutoMovieMotionHumanDominance";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";

/**
 * A capability for reading another performer's body, resolved bones, root and
 * optional posture at film instants. Action planning uses this resolved view
 * separately from authored performer configuration.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPerformerReader {
  /** Their body. */
  body: IAutoMovieMotionHumanBody;

  /**
   * Their dominant hand and foot, as the performance resolved them once for
   * that performer (`IAutoMovieMotionHumanPerformer.dominance`). A law that
   * defaults a partner's limb, such as the hand a receiver takes a handover
   * with, reads it here, so both partners' laws agree on the side.
   */
  dominance: IAutoMovieMotionHumanDominance;

  /**
   * Prepare a demand for their displayed world bones.
   *
   * @param requested Optional observed bone names; omission requests the
   *   complete displayed hierarchy.
   * @returns The reader at a film second, giving fresh resolved bones by rig
   *   bone. Only requested reachable bones are included when supplied.
   */
  prepareBones(
    requested?: readonly AutoMovieHumanoidBone[],
  ): (t: number) => IAutoMovieResolvedBones;

  /**
   * Where their placed actions put their root at a film second, readable while
   * a law plans: a follower, an escort or an interception plans its own path
   * from where the other will be, not from where they stood when it began.
   *
   * It is the root their active action writes (the point a law places a body
   * by, as its own `entry.posture.root` is: carried within the pelvis, a few
   * centimetres from the pelvis joint on the floor plan), before layers and
   * before the decaying offset of a cut, so it costs one posture of theirs and
   * reads no pose. Before their first action it is their starting place, and
   * after their last it is where that action left them.
   *
   * The other's path is known only as far as the composition has placed it, in
   * the order the composition is written (a sequence part by part, a parallel
   * group part by part), so the person read is composed before the one who
   * reads.
   *
   * @param t Film seconds.
   * @returns Their root.
   * @throws {AutoMovieMotionHumanRefusal} A `participant` refusal when the second lies after
   *   their last placed action while later actions of theirs are still to be
   *   placed.
   */
  root(t: number): IAutoMovieMotionHumanActionContext.IRoot;

  /**
   * Their placed posture at a film second, read under the same rule as `root`:
   * the posture their active action writes, before layers and the decaying
   * offset of a cut. An instanced member displays it moved (`instance`). Absent
   * where the context reads no placed path.
   *
   * @param t Film seconds.
   * @returns Their posture.
   * @throws {AutoMovieMotionHumanRefusal} As `root` does.
   */
  posture?(t: number): IAutoMovieMotionHumanPosture;
}
