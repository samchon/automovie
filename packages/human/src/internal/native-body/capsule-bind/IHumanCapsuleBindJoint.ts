import type { IHumanCapsuleBindStep } from "./IHumanCapsuleBindStep";

/**
 * Injectable bind specification for one articulated joint in capsule-contest
 * linear-blend skinning.
 *
 * Mathematical and anatomical basis:
 * - Each vertex's child-frame share `w in [0, 1]` (with complementary parent
 *   share `1 - w`, forming a two-frame partition of unity) is the product of:
 *   1. a capsule-distance contest step `S_contest(min_r(d_r / R_r) - d_c / R_c)`
 *      normalized by each bone chain's local skin depth `R`, and
 *   2. a longitudinal step `S_along(((p - o) · a) / R_c)` along the moving
 *      chain's proximal bone axis `a`.
 * - Preset step parameters calibrated against MPFB2/HM08 default weights
 *   (`Source`: least-squares fit to `weights.default.json`) remain provisional
 *   approximations (`ESTIMATE`) until multi-subject anatomical skinning data
 *   replace them.
 */
export interface IHumanCapsuleBindJoint {
  /** Articulated segment name whose parent joint rotates. */
  readonly name: string;
  /** Moving skeletal chain datum names starting at the joint pivot. */
  readonly chain: readonly string[];
  /** Competing rival skeletal chains; a trailing `'` denotes the mirrored twin datum. */
  readonly rivals: readonly (readonly string[])[];
  /** Regular expression admitting only surface owners eligible to deform under this joint. */
  readonly owners: RegExp;
  /** Quintic step on normalized rival-minus-moving capsule distance contest. */
  readonly contest: IHumanCapsuleBindStep;
  /** Quintic step on normalized projection along the moving chain's first segment. */
  readonly along: IHumanCapsuleBindStep;
}
