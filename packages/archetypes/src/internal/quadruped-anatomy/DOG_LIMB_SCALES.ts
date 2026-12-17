import type { DogCohort } from "./DogCohort";

/**
 * What one metre of the dm_control dog's limb (`DOG_LIMB_SEGMENTS`) becomes in
 * each cohort, as a fraction of the height at the withers, so that the standing
 * limb reaches that cohort's shoulder or hip joint.
 *
 * Each is `(joint - pad) / drop`, with lengths over the height at the withers:
 *
 * - `joint` is the joint's height: `1 - shoulderDrop` in front and `tailBase /
 *   withers - hipDrop` behind (`DOG_SKELETON_SITES`, `DOG_BODY_MEASURES`).
 * - `pad` is how far the flat sole's edge lies below the digit's axis:
 *   `foreCircumference / (2 * pi * withers)` times the sine of the digit's
 *   angle, `0.02 / hypot(0.02, 0.024)` in front and `0.026 / hypot(0.026,
 *   0.033)` behind.
 * - `drop` is the sum of the source limb's vertical components: 0.145 + 0.19 +
 *   0.06 + 0.024 m in front and 0.16702 + 0.13824 + 0.11993 + 0.033 m behind.
 */
export const DOG_LIMB_SCALES: Readonly<
  Record<DogCohort, Readonly<Record<"fore" | "hind", number>>>
> = {
  pet: { fore: 1.7299780477009783, hind: 1.7991263981711578 },
  show: { fore: 1.7285143729247525, hind: 1.7509205069005178 },
  sled: { fore: 1.731409706831126, hind: 1.7946933725787997 },
};
