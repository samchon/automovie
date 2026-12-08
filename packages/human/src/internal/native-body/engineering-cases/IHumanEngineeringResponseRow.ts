/**
 * One conditional linear limb-response row mapping standardized trunk-girth
 * deviations `(r_j - 1) / cv_j` to a proportional limb-site scale factor
 * `k = 1 + cv * sum_j(beta_j * (r_j - 1) / cv_j)`.
 */
export interface IHumanEngineeringResponseRow {
  /** Target limb or root site scaled isotropically by `k`. */
  readonly name:
    | "upperArm"
    | "elbow"
    | "forearm"
    | "wrist"
    | "rootLeg"
    | "knee"
    | "calf";
  /** Target site coefficient of variation (`SD / mean`, dimensionless > 0). */
  readonly cv: number;
  /** Standardized regression weights aligned with `[hip, omphalion, underbust, bust, neck]`. */
  readonly beta: readonly [number, number, number, number, number];
}
