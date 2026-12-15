import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBindingLimb,
} from "@automovie/interface";

import { HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS } from "../../internal/anatomical-support/limb-capsule/HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS";
import { humanLimbCapsuleDepth } from "../../internal/anatomical-support/limb-capsule/humanLimbCapsuleDepth";
import { humanLimbCapsuleFamily } from "../../internal/anatomical-support/limb-capsule/humanLimbCapsuleFamily";
import { humanLimbCapsuleGirth } from "../../internal/anatomical-support/limb-capsule/humanLimbCapsuleGirth";
import { humanLimbCapsuleHeight } from "../../internal/anatomical-support/limb-capsule/humanLimbCapsuleHeight";
import { humanLimbCapsuleNearest } from "../../internal/anatomical-support/limb-capsule/humanLimbCapsuleNearest";

/**
 * Capsule geometry of the binding's limbs: how far a point stands from a
 * limb's flesh, and which limbs belong to a limb.
 *
 * A limb's flesh is a capsule from its joint to its end whose radius runs from
 * `near` to `far` along the segment. Comparing capsules decides what lies
 * beside what (an arm against the trunk, a finger against its neighbour, the
 * head against the neck); it cannot hand skin down a limb, which the planes of
 * the tree do. Every contest of the binding reads the numbers here, so a
 * contest changes by its width and its capsules, not by its measure.
 */
export namespace AutoMovieHumanLimbCapsule {
  /** Smallest limb radius a capsule is measured in, mm (convention: a bone's flesh is never thinner than a finger's tip). */
  export const MINIMUM_RADIUS = HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS;

  /**
   * A limb's capsule radius from its joint's girth radius.
   *
   * @param radius The joint's girth radius, calibration millimetres.
   * @param scale Metres per calibration millimetre.
   * @returns The radius, metres, at least {@link MINIMUM_RADIUS}.
   */
  export function girth(radius: number, scale: number): number {
    return humanLimbCapsuleGirth(radius, scale);
  }

  /**
   * A point's height over a limb's capsule.
   *
   * The nearest point on the segment decides the axis distance, and the
   * radius there grows cubically from `near` to `far` (convention: a limb
   * keeps its girth over most of its length and swells or narrows at its end).
   *
   * @param p The point, metres.
   * @param limb The limb.
   * @returns Distance to the capsule's surface, metres; negative inside it.
   */
  export function height(
    p: AutoMovieVector3Tuple,
    limb: IAutoMovieHumanBindingLimb,
  ): number {
    return humanLimbCapsuleHeight(p, limb);
  }

  /**
   * Smallest height of a point over a set of capsules.
   *
   * @param p The point, metres.
   * @param limbs The capsules.
   * @returns The least height, metres; infinity for no capsule.
   */
  export function nearest(
    p: AutoMovieVector3Tuple,
    limbs: readonly IAutoMovieHumanBindingLimb[],
  ): number {
    return humanLimbCapsuleNearest(p, limbs);
  }

  /**
   * A limb and every limb below it.
   *
   * @param limb The limb.
   * @returns The limb first, then its descendants depth first.
   */
  export function family(
    limb: IAutoMovieHumanBindingLimb,
  ): IAutoMovieHumanBindingLimb[] {
    return humanLimbCapsuleFamily(limb);
  }

  /**
   * A limb's length.
   *
   * @param limb The limb.
   * @returns Distance from its start to its end, metres.
   */
  export function length(limb: IAutoMovieHumanBindingLimb): number {
    return AutoMovieCoreSolidVector.distance(limb.to, limb.from);
  }

  /**
   * Distance from a point to the nearest skin sample: the skin's depth there.
   *
   * @param p The point, metres.
   * @param skin Skin samples, metres, three numbers each.
   * @returns The distance, metres; infinity for no sample.
   */
  export function depth(p: AutoMovieVector3Tuple, skin: Float64Array): number {
    return humanLimbCapsuleDepth(p, skin);
  }
}
