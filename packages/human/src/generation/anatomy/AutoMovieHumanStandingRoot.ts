import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanStandingRootPlace } from "../../internal/kinematics/standing-root/humanStandingRootPlace";

/**
 * The height a standing figure's root stands at: derived from the person's own chain, so the soles stay on the floor when a leg's
 * length changes.
 *
 * A chain's root (the pelvis) holds its origin in the figure's frame, and every other segment hangs on it. A thigh or a shank of another
 * length therefore moves the feet, not the pelvis: with the root's height stored, the figure floats or sinks by the legs' change. The
 * standing figure's premise is the reverse: the floor is fixed and the pelvis stands on the legs.
 *
 * The law reads no skin. The sole is a surface of the supporting segment (the foot), fixed in that segment's frame, and no length field
 * changes a foot's extent along the sole's normal (`AutoMovieHumanF1SegmentLengths` spreads a foot along and across its sole only). The
 * chain's reference rotations do not change with a length either. So the sole's lowest point keeps its height above the supporting
 * segment's origin, and the soles stay on the floor exactly when that origin keeps the height it has on the reference chain. In an erect
 * stance this is the stature's decomposition `hip centre height = ankle centre height + shank + thigh` along the segments' own rest
 * directions (de Leva 1996, whose thigh and shank are the hip-to-knee and knee-to-ankle joint centre lengths).
 *
 * Limits: one supporting segment is read, so both feet stand level only on a chain whose two sides are reflections (f1's are, by
 * construction); a posed figure, whose rotations differ from the reference's, needs its support chosen by the pose and is outside this
 * law.
 */
export namespace AutoMovieHumanStandingRoot {
  /**
   * A person's chain with its root moved along `up` so that the supporting segment's origin stands as high as on the reference chain.
   * A person whose support already stands there gets the given chain itself.
   *
   * @param reference The chain the floor was read on: its supporting segment's height is the one to keep.
   * @param person The person's chain, the same tree with edited offsets, parent first.
   * @param support The supporting segment's name, the one whose frame holds the sole.
   * @param up The floor's unit normal in the figure's frame.
   */
  export function place(
    reference: readonly IAutoMovieHumanSegmentJoint[],
    person: readonly IAutoMovieHumanSegmentJoint[],
    support: string,
    up: AutoMovieVector3Tuple,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanStandingRootPlace(reference, person, support, up);
  }
}
