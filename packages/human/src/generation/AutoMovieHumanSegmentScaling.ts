import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentScalingChain } from "../internal/kinematics/segment-scaling/humanSegmentScalingChain";
import { humanSegmentScalingSpread } from "../internal/kinematics/segment-scaling/humanSegmentScalingSpread";

/**
 * Segment lengths as edits of a chain: a segment's length moves the joint at its far end along the segment, so every joint centre and
 * relative frame past it follows through the chain composer (`AutoMovieHumanSegmentFrame.world`), and a later segment keeps its own
 * length and translates. This is the station law the reference conic family's limb law proved on f1 in step 2 of #3151, moved into
 * the package.
 *
 * A joint's offset in its parent's frame is scaled by one ratio (a long bone: the far joint along the bone), or, inside a segment whose
 * children spread across it (the hand's metacarpal heads, the foot's metatarsal heads), by one ratio along the segment's axis and another
 * across it, the third direction kept. Rotations are never changed. A chain with no changed offset is returned as given.
 */
export namespace AutoMovieHumanSegmentScaling {
  /** One joint's offset edit: a ratio, or an along/across map in the parent's frame. */
  export type IScale = IUniform | IOffset;

  /** Multiply the parent-local joint offset by a positive ratio. */
  export interface IUniform {
    /** Discriminates a uniform ratio. */
    type: "uniform";

    /** The positive ratio. */
    ratio: number;

    /** Absent on a uniform edit. */
    transform?: never;
  }

  /** Transform a joint offset expressed in the parent's local frame. */
  export interface IOffset {
    /** Discriminates an offset transform. */
    type: "offset";

    /** Map the parent-local offset to its scaled offset. */
    transform: (offset: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;

    /** Absent on an offset edit. */
    ratio?: never;
  }

  /**
   * A local vector scaled along the unit `a` by `along` and along the unit `b`, square to `a`, by `across`; the third direction kept.
   * Equal ratios of one return the vector itself.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's `scaleIn`: `p + (along - 1)(p.a)a + (across - 1)(p.b)b`.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One closed-form map.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive ratios and axes that are not unit and square are refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work per vector.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains two axes and two ratios.
   */
  export function spread(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, along: number, across: number): (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
    return humanSegmentScalingSpread(a, b, along, across);
  }

  /**
   * The chain with the named joints' offsets edited. Joints absent from `scales`, or whose edit returns their own offset (a ratio of
   * one), keep their records; with no record changed the given chain itself is returned, so an unchanged person keeps the stored chain's
   * identity and its reference frames.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The offset of the joint at a segment's far end is the segment in its parent's frame; scaling it moves that joint and its descendants by composition.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the chain.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A named joint the chain lacks, or a nonpositive ratio, is refused; rotations are never touched.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Unchanged records and the unchanged chain are borrowed.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources A changed result owns one array and the edited records.
   */
  export function chain(
    base: readonly IAutoMovieHumanSegmentJoint[],
    scales: ReadonlyMap<string, IScale>,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanSegmentScalingChain(base, scales);
  }
}
