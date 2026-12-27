/**
 * One side of a model that is the mirror image of the other: the left crank of a pair, the
 * right half of a rack, one row of seats across an aisle.
 *
 * The author states one side. The compiler makes each solid once, stands its image across
 * the plane, and turns, slides and touches there as the stated side does: the same value of
 * both joints gives the mirrored motion. The rest of the model names the images like any
 * other part, joint or site. A generated image takes its placement from its source, so no
 * connection places it. A pair of already stated names only joins the symmetry.
 *
 * What is not named in `pairs` lies in the middle and maps onto itself. The mirror becomes a
 * symmetry of the rig under its `id`, so a motion of one side can be mapped to the other.
 *
 * Entries with one `id` in one plane are one mirror. A part that stands in some variants
 * only has its pair in an entry of its own under the same `when`.
 *
 * A pair of cranks is `{ id: "sides", pairs: { rightCrank: "leftCrank", rightPedal:
 * "leftPedal" } }`, where `rightCrank` is a part and `rightPedal` a joint.
 */
export interface IAutoMovieModelMirror {
  /** Id of the mirror, which its symmetry in the rig takes. */
  id: string;

  /**
   * The axis of the model that crosses the plane, along which the image lies.
   *
   * @default "x"
   */
  across?: "x" | "y" | "z";

  /**
   * Where the plane stands on that axis, metres, in the axes in which the parts are placed,
   * before `stands` or `origin` moves the model.
   *
   * @default 0
   */
  at?: number;

  /**
   * Ids of the parts, joints, sites and couplings of one side, each with the id of its image.
   *
   * A name that a part and a joint share stands for both. A repeated part or contact stands
   * for all its copies, whose images are numbered alike. A source may be an image of another
   * mirror, so two mirrors stand four legs.
   *
   * A pair whose image the author states too, such as a channel, a share, an end, a site of
   * the rig or a loose part, makes nothing new and only joins the symmetry.
   */
  pairs: Readonly<Record<string, string>>;
}
