/**
 * Injectable policy partitioning a skeleton's joints into articulated joints
 * (which return to the Neutral-0 identity rotation `I_3`) and bound joints
 * (whose skin is constructed on the reference mount and articulated to neutral
 * by linear-blend skinning rather than geometric rebuild).
 *
 * Scientific basis:
 * - Neutral-0 clinical convention (`Source`: AAOS / ISB Wu et al. 2002, 2005):
 *   when adjacent segment frames share the same anatomical basis, zero joint
 *   angle corresponds to the `3 x 3` identity rotation matrix `I_3`.
 * - Rigid attachments (ear, nose, eye, mouth, breast) and non-articulated
 *   trunk segments are absent from `articulated` and keep their reference
 *   mounts in every pose.
 */
export interface IHumanNeutralPosePolicy {
  /** Segment names whose parent joint is articulated under Neutral-0. */
  readonly articulated: readonly string[];
  /** Subset of articulated joints held at reference mount during skin build and posed by bind. */
  readonly bound: readonly string[];
}
