import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Makes every foot goal of a stepping gait reachable on the actual pelvis, the
 * footskate cleanup of Kovar, Schreiner and Gleicher (2002): the contacts are
 * enforced by IK, and the root moves so the IK can meet them.
 *
 * `ground` settles the pelvis against the stances. It lowers the root until
 * each stance's ankle is reached with the knee at least `walkReachShort.KNEE`
 * degrees bent and turns the pelvis no further than `TWIST` from each stance's
 * foot (`pelvis`). Each foot claims a lowering (`short`), signed, so a leg with
 * slack claims less than none. A swinging foot claims through the stance it
 * left or the stance it lands in, its claim fading out over the first `FADE` of
 * its swing and in over the last on a minimum-jerk weight (Flash and Hogan
 * 1985), unless the caller names its claim, as a walk does over the second half
 * of a swing (`walkDescent`). The two feet's claims and none at all join in a
 * smooth maximum `CLAIM` wide (the engine's `smoothMinimum`, negated), which
 * never lowers less than either asks, so the pelvis is continuous with its rate
 * through every contact event and where a leg runs out of slack. The stances
 * are placed against the lowered hips, which changes what they claim, so the
 * lowering is the one whose stances claim exactly it, found between none and
 * the first claim by the engine's `bracketedRoot`. Each stance is held by
 * `walkReachStance`: a shank leaning toward the ankle's dorsal limit raises its
 * heel about its ball (`walkLeg.heelRise`, from `walkLeg.ROCKER` of room on),
 * or lowers its toes about its heel in the heel rocker; a thigh that would
 * trail more than `walkReachStance.TRAIL` raises it further; and a foot pivots
 * on its toe pad by the pelvis's turn beyond `TWIST`, in proportion to its
 * heel's rise up to `HEEL_UP`, the pivot of a stepping turn. The hip joints are
 * read from the pelvis posed by the root, the heading and the pelvis joint, so
 * its rotation and list count.
 *
 * `swing` then holds a swinging foot inside the leg's reach, the hip's
 * extension, the hip's rotation and the ankle's range under that pelvis, and
 * off the floor. A turning pelvis can leave a stance outside them (a trailing
 * foot far behind or aside of its hip at toe-off), so a walk passes the swing's
 * share and the clamps come in over its first `FADE` and go over its last, the
 * swing leaving and joining its stances where they stand.
 */

/**
 * A pelvis turned toward its stances, before it is lowered.
 */
export interface IWalkReachPelvis {
  /**
   * The heading, degrees.
   */
  yaw: number;

  /**
   * Each foot's pivot turn on its toe pad, degrees.
   */
  pivots: Record<AutoMovieHumanSide, number>;

  /**
   * The hip joints, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
