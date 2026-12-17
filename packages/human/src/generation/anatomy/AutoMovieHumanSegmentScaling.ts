import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentScalingChain } from "../../internal/kinematics/segment-scaling/humanSegmentScalingChain";
import { humanSegmentScalingSpread } from "../../internal/kinematics/segment-scaling/humanSegmentScalingSpread";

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

    /**
     * The positive ratio.
     *
     * @exclusiveMinimum 0
     */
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
   */
  export function spread(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    along: number,
    across: number,
  ): (
    p: AutoMovieVector3Tuple,
  ) => AutoMovieVector3Tuple {
    return humanSegmentScalingSpread(a, b, along, across);
  }

  /**
   * The chain with the named joints' offsets edited. Joints absent from `scales`, or whose edit returns their own offset (a ratio of
   * one), keep their records; with no record changed the given chain itself is returned, so an unchanged person keeps the stored chain's
   * identity and its reference frames.
   */
  export function chain(
    base: readonly IAutoMovieHumanSegmentJoint[],
    scales: ReadonlyMap<string, IScale>,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanSegmentScalingChain(base, scales);
  }
}
