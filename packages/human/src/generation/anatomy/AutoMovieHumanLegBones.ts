import type { IAutoMovieHumanLegBones } from "@automovie/interface";

import { HUMAN_LEG_BONES_ABDUCTION } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_ABDUCTION";
import { HUMAN_LEG_BONES_FORWARD } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_FORWARD";
import { HUMAN_LEG_BONES_HARA_DROP } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_HARA_DROP";
import { HUMAN_LEG_BONES_HARA_DROP_SLOPE } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_HARA_DROP_SLOPE";
import { HUMAN_LEG_BONES_HARA_LATERAL } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_HARA_LATERAL";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { HUMAN_LEG_BONES_HIP } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "../../internal/leg/leg-bones/HUMAN_LEG_BONES_KNEE";
import { humanLegBonesOf } from "../../internal/leg/leg-bones/humanLegBonesOf";

/**
 * The leg's three joint centres, placed from the person's inputs at their
 * published definitions before any skin: the hip, the knee and the ankle of
 * the left leg, in the body frame (forward +X, up +Y, left +Z, calibration
 * millimetres). The right leg is the reflection `z -> -z` (rule J6).
 *
 * - Heights: the hip centre at 0.518 S and the knee centre at 0.2865 S, the
 *   ANSUR II joint-centre stature fractions of de Leva's offsets (sexes
 *   averaged, `docs/anatomy/skeleton.md`); the ankle centre at the lateral
 *   malleolus height, which is the `ankleHeight` input's own definition.
 *   Measured hipHeight and kneeHeight independently override these estimates.
 *   Measured stanceBreadth sets the distance between ankle centres.
 * - Hip, lateral: Hara et al. 2016 (`docs/sources/hara-2016.md`), the hip
 *   centre `Y = 8 + 0.086 LL` outside the midline of the anterior superior
 *   iliac spines and `Z = -9 - 0.078 LL` under them, `LL` the length from the
 *   spine to the medial malleolus. `LL` is read as the vertical distance from
 *   the spine's height to the ankle centre's, midway between the malleoli (the
 *   spines' height follows from `Z`); the lateral and forward offsets between the two points (about
 *   6 and 50 mm of 880) change the length by 0.15 %, 0.1 mm of `Y`.
 * - Ankle, lateral: the leg's abduction in SOMA-X's bind pose, whose weights
 *   and correctives the skin takes, or half a measured stanceBreadth.
 * - Knee, lateral: on the straight hip-to-ankle line, the mechanical axis of
 *   the lower limb, whose hip-knee-ankle angle is within 0 to 1.5 degrees in
 *   healthy adults.
 * - Forward: the hip stands where MakeHuman's average young woman and man
 *   (MPFB2 d9648f3257, CC0) hold it over the ankles, per stature, the same
 *   line the thigh's sections were measured about, unless an observed
 *   hipForward replaces it; the ankle stands at the
 *   frame's origin, and the knee on their chord: the
 *   bones stand in the Neutral-0 position, whose knee is the extended knee
 *   every flexion is measured from (`docs/sources/dguv-f4030-neutral-zero.md`),
 *   so the femur's and the tibia's mechanical axes are one line in the
 *   sagittal plane as in the frontal one. A standing person's slight flexion
 *   or hyperextension is a pose from that zero, not a bone place.
 */
export namespace AutoMovieHumanLegBones {
  /** Hip joint centre height, share of stature: ANSUR II trochanterion height plus de Leva's 2.8 / 3.2 mm, sexes averaged. */
  export const HIP = HUMAN_LEG_BONES_HIP;

  /** Knee joint centre height, share of stature: ANSUR II tibiale height plus de Leva's 29.4 / 33.5 mm, sexes averaged. */
  export const KNEE = HUMAN_LEG_BONES_KNEE;

  /** Hara 2016, lateral: constant of `Y = 8 + 0.086 LL`, world mm. */
  export const HARA_LATERAL = HUMAN_LEG_BONES_HARA_LATERAL;

  /** Hara 2016, lateral: slope of `Y` in `LL`. */
  export const HARA_LATERAL_SLOPE = HUMAN_LEG_BONES_HARA_LATERAL_SLOPE;

  /** Hara 2016, vertical: constant of `Z = -9 - 0.078 LL`, world mm (the hip centre's drop below the spines). */
  export const HARA_DROP = HUMAN_LEG_BONES_HARA_DROP;

  /** Hara 2016, vertical: slope of the drop in `LL`. */
  export const HARA_DROP_SLOPE = HUMAN_LEG_BONES_HARA_DROP_SLOPE;

  /** How far SOMA-X's bind pose stands the leg out from the hip to the ankle, per drop. */
  export const ABDUCTION = HUMAN_LEG_BONES_ABDUCTION;

  /** The hip joint's centre forward of the ankles' midpoint, per stature (negative: behind). */
  export const FORWARD = HUMAN_LEG_BONES_FORWARD;

  /**
   * The left leg's joint centres.
   *
   * @param input Stature, scale, ankle height and any observed place.
   * @returns The centres; the hip is above the knee and the knee above the ankle.
   * @throws {Error} When an input is not positive or the joints are not stacked.
   */
  export function of(
    input: IAutoMovieHumanLegBones.IInput,
  ): IAutoMovieHumanLegBones.IBones {
    return humanLegBonesOf(input);
  }
}
