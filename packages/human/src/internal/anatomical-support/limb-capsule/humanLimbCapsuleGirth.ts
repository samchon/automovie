import { HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS } from "./HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS";

/**
 * A limb's capsule radius from its joint's girth radius.
 *
 * @param radius The joint's girth radius, calibration millimetres.
 * @param scale Metres per calibration millimetre.
 * @returns The radius, metres, at least {@link MINIMUM_RADIUS}.
 */
export function humanLimbCapsuleGirth(radius: number, scale: number): number {
  return Math.max(radius, HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS) * scale;
}
