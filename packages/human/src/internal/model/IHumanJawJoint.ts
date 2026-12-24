import type { IAutoMovieVector3 } from "@automovie/interface";

import type { humanJawConstraint } from "../skin-rig/humanJawConstraint";

/** Joint of a person's jaw as the skin has it. Its rest is the closed mouth. */
export interface IHumanJawJoint {
  /** Place of the joint in the posture of the bind, in metres: `x` left, `y` up and `z` forward. */
  readonly pivot: IAutoMovieVector3;
  /**
   * Axes of the clinical angles in the same directions. A positive flexion opens
   * the mouth. The jaw turns by its flexion first, then by the abduction and the
   * twist, all about axes that stay with the head.
   */
  readonly axes: Readonly<Record<"flexion" | "abduction" | "twist", IAutoMovieVector3>>;
  /** Range of each angle, in degrees. */
  readonly range: Readonly<ReturnType<typeof humanJawConstraint>>;
}
