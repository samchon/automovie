import type { HumanBodySegmentName } from "./HumanBodySegmentName";

/**
 * How a segment's skin weight is shared among the joints that carry it, on
 * the left side; the right side is its mirror image.
 *
 * A vertex's weight on the family's bones is split among `members` by a
 * normalized exponential (softmax) of each member's logit, as in
 * multinomial logistic regression. The logit is read at the vertex's place
 * in the segment's frame, in units of the segment's reference length: `s`
 * along it, `a` anterior and `o` outward. It is
 * `bias + along s + curvature s^2 + anterior a + outward o`: quadratic
 * along the segment and affine across it. An affine logit across the
 * segment is a direction preference whose strength vanishes on the axis,
 * so the shares are smooth everywhere, the axis included. A polar angle
 * around the axis has no continuous extension there. The shares sum to one
 * and depend on the vertex's place alone.
 */
export interface IHumanBodyWeightLaw {
  /** The family's name, the bone whose weight it shares, such as `UpperArm`. */
  family: string;

  /** The segment the logits are read on. */
  segment: HumanBodySegmentName;

  /**
   * Whether the family is central and its members stand on both sides: each
   * member also scores mirrored, on the other side, under the right prefix.
   */
  mirrored: boolean;

  /** The joints sharing the weight; the first one's logit is zero. */
  members: readonly IHumanBodyWeightLaw.IMember[];
}
export namespace IHumanBodyWeightLaw {
  /** One joint sharing a family's weight. */
  export interface IMember {
    /** `bone`, the family's bone, or a body helper's name without its side prefix. */
    member: string;

    /** The MetaHuman joints the member measures. */
    metahuman: string;

    /** Log-odds at the segment's joint, against the first member. */
    bias: number;

    /** Slope of the log-odds along the segment, per reference length. */
    along: number;

    /** Curvature of the log-odds along the segment, per squared reference length. */
    curvature: number;

    /** Slope of the log-odds toward the front, per reference length. */
    anterior: number;

    /** Slope of the log-odds toward the side, per reference length. */
    outward: number;
  }
}
