import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A whole-body pose of an equid on its own hooves: its trunk moved as one rigid
 * body, each limb either placed with its hoof at a point or folded off the
 * floor, solved through the rig.
 *
 * The trunk with the hindquarters, neck, head and tail is one rigid body moved
 * from the rest model by `trunk`. A placed limb keeps its terminal endpoint on
 * an anchor with the terminal bar's base direction in the world, so a flat hoof
 * stays flat, and its proximal bars are solved by the shared exact limb owner
 * (`QuadrupedLimb`) with a declared relative fold; an anchor
 * on the floor is a planted support. A folded limb turns its joints from a
 * given chain by declared angles, forward kinematics in the trunk's own frame.
 * Each bar is then turned from its rest direction onto its posed one and every
 * part and contact rides its declared carrier
 * (`AutoMovieArchetypeQuadrupedSkeleton.apply`). A limb that cannot reach its
 * anchor, or a pose that puts any part under the floor, is refused. The centre
 * of mass is approximated by the rest model's carried rigidly with the trunk,
 * neglecting what the limbs, neck and head shift: a stated coarse proxy for
 * weight transfer, not a load distribution.
 */
/**
 * A limb whose hoof is placed at a point: on the floor it is a planted
 * support.
 */
export interface IEquineBodyPosePlaced {
  /**
   * Discriminator.
   */
  kind: "placed";

  /**
   * The terminal endpoint, base model space, metres.
   */
  anchor: IAutoMovieVector3;

  /**
   * Relative carpus or hock fold, degrees.
   */
  fold: number;

  /**
   * The terminal bar's direction in the base model's space, such as a hoof
   * tipped onto its toe; the base direction, a flat hoof, when absent.
   */
  direction?: IAutoMovieVector3;
}
