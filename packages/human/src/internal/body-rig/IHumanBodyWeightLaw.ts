import type { HumanBodySegmentName } from "./HumanBodySegmentName";

/**
 * How a segment's skin weight is shared among the joints that carry it, on
 * the left side; the right side is its mirror image.
 *
 * A vertex's weight on the family's bones is split among `members` by a
 * normalized exponential (softmax) of each member's logit, as in
 * multinomial logistic regression. The logit is read at the vertex's place
 * in the segment's frame, in units of the segment's reference length: `s`
 * along it, `a` anterior and `o` outward. It is a full quadratic,
 * `bias + along s + anterior a + outward o + alongAlong s^2
 * + alongAnterior s a + alongOutward s o + anteriorAnterior a^2
 * + anteriorOutward a o + outwardOutward o^2`, the logit of Gaussian class
 * conditionals with their own covariances. A polynomial in the segment's
 * coordinates is smooth everywhere, its axis included, where a polar angle
 * around the axis has no continuous extension. The shares sum to one and
 * depend on the vertex's place alone.
 */
export interface IHumanBodyWeightLaw {
  /** The family's name, the primary bone whose weight it shares, such as `Shoulder`. */
  family: string;

  /**
   * Additional bone families pooled with `family` before applying the softmax
   * partition, such as `["UpperArm"]` when the clavicle and upper-arm helpers
   * share one continuous multinomial law across the glenohumeral joint.
   */
  companions?: readonly string[];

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
  /**
   * One joint sharing a family's weight: its log-odds against the first
   * member, with coordinates in reference lengths.
   */
  export interface IMember {
    /** `bone`, the family's bone, or a body helper's name without its side prefix. */
    member: string;

    /** The MetaHuman joints the member measures. */
    metahuman: string;

    /** Log-odds at the segment's joint. */
    bias: number;

    /** Coefficient of `s`. */
    along: number;

    /** Coefficient of `a`. */
    anterior: number;

    /** Coefficient of `o`. */
    outward: number;

    /** Coefficient of `s^2`. */
    alongAlong: number;

    /** Coefficient of `s a`. */
    alongAnterior: number;

    /** Coefficient of `s o`. */
    alongOutward: number;

    /** Coefficient of `a^2`. */
    anteriorAnterior: number;

    /** Coefficient of `a o`. */
    anteriorOutward: number;

    /** Coefficient of `o^2`. */
    outwardOutward: number;
  }
}
