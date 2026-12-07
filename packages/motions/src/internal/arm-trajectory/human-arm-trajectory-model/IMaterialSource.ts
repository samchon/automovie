import type { IHumanArmBase } from "../kinematics/IHumanArmBase";

/**
 * The authored self-support bones and native body for an arm trajectory.
 */
export interface IMaterialSource {
  /**
   * The supported bone of each hand, when the author names one.
   */
  bones: readonly (string | undefined)[];
  /**
   * The action's original base at a second on its waypoints' clock.
   */
  at(t: number): IHumanArmBase;
}
