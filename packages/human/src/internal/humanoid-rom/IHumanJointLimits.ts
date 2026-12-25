import type { IAutoMovieHumanJointRange } from "@automovie/interface";

import type { IHumanAngleRange } from "./IHumanAngleRange";
import type { IHumanFlexedCeiling } from "./IHumanFlexedCeiling";
import type { IHumanSwingTwistLimit } from "./IHumanSwingTwistLimit";

/**
 * The range of motion of one joint of a person as the clinic states it, in degrees.
 *
 * Both rigs of a person take their ranges from it. An axis that is `null` does not turn. Flexion,
 * abduction and external rotation are positive, and extension, adduction and internal rotation
 * negative.
 *
 * Reference: norms of clinical goniometry (AAOS; Norkin and White, Measurement of Joint Motion).
 */
export interface IHumanJointLimits {
  /** Flexion and extension. */
  flexion: IHumanAngleRange | null;

  /** Abduction and adduction. */
  abduction: IHumanAngleRange | null;

  /** How the range of abduction changes as the joint flexes, as that of a hip does. */
  abductionFlexed?: IHumanFlexedCeiling | null;

  /** Turn about the length of the limb. */
  twist: IHumanAngleRange | null;

  /** How the range of the twist changes as the joint flexes. */
  twistFlexed?: IHumanFlexedCeiling | null;

  /**
   * Greatest angle of flexion and abduction together,
   * `2 * acos(cos(flexion / 2) * cos(abduction / 2))`. Absent or `null`, none.
   */
  swingDeg?: number | null;

  /** Limit by swing and twist in place of the three angles, for a shoulder. */
  swingTwist?: IHumanSwingTwistLimit | null;

  /**
   * What is stated of this person. A shoulder with a measured border and a collarbone that goes
   * with its arm have laws of their own, which only a stated range narrows. Absent, the range is
   * the usual one.
   */
  stated?: Omit<IAutoMovieHumanJointRange, "joint">;
}
