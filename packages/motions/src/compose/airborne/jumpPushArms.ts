import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

import { STAND_ELBOW } from "../locomotion/STAND_ELBOW";
import { jumpJoints } from "./jumpJoints";
import type { jumpPush } from "./jumpPush";

export namespace jumpPushArms {
  /*
   * A jump push's arm tracks (`jumpPush`): each upper arm from its entered
   * flexion and rate to the take-off swing, and each elbow's gap from the jump's
   * elbow rule faded with its rate to none at the take-off, read from the push's
   * entry.
   * Parameter scope: What the push builds its arm tracks from.
   * Returns: The arm readers.
   */
  export function prepareJumpPushArms(scope: IJumpPushArmsScope): IJumpPushArmsArms {
    const { entry }: IJumpPushArmsScope = scope;
    const joints: IAutoMovieMotionHumanEntryState["posture"]["joints"] =
      entry.posture.joints;
    const rates: IAutoMovieMotionHumanEntryState["velocity"]["joints"] =
      entry.velocity.joints;
    return {
      left: prepareArm(
        joints.leftUpperArm?.[0] ?? 0,
        rates[AutoMovieEngineBoneIndex.leftUpperArm]?.[0] ?? 0,
        joints.leftLowerArm?.[0],
        rates[AutoMovieEngineBoneIndex.leftLowerArm]?.[0] ?? 0,
      ),
      right: prepareArm(
        joints.rightUpperArm?.[0] ?? 0,
        rates[AutoMovieEngineBoneIndex.rightUpperArm]?.[0] ?? 0,
        joints.rightLowerArm?.[0],
        rates[AutoMovieEngineBoneIndex.rightLowerArm]?.[0] ?? 0,
      ),
    };
  }

  /*
   * One arm's readers, of its entered shoulder flexion and its rate, and of its
   * entered elbow flexion, absent when the entry has no elbow, and its rate.
   */
  function prepareArm(
    from: number,
    rate: number,
    elbow: number | undefined,
    elbowRate: number,
  ): IJumpPushArmsArm {
    // Sixty degrees minus the entered flexion, preserving the original
    // subtraction.
    const delta: number = jumpJoints.JUMP_JOINTS_TAKEOFF - from;
    // The jump's elbow rule is the relaxed elbow plus a third of the
    // shoulder's flexion (`JUMP_JOINTS_SHOULDER_PER_ELBOW`); the entered
    // elbow's gap from it, and that gap's rate, are what the push fades. Both
    // are zero when the entry has no elbow.
    const ruled: number = STAND_ELBOW + from / jumpJoints.JUMP_JOINTS_SHOULDER_PER_ELBOW;
    const bend: number = elbow === undefined ? 0 : elbow - ruled;
    const bending: number =
      elbow === undefined
        ? 0
        : elbowRate - rate / jumpJoints.JUMP_JOINTS_SHOULDER_PER_ELBOW;
    return {
      rate,
      arm: (phase: jumpPush.IJumpPushPhase): number =>
        from + delta * phase.ratio + rate * phase.carry,
      elbow: (phase: jumpPush.IJumpPushPhase): number =>
        bend * (1 - phase.ratio) + bending * phase.carry,
    };
  }

  /*
   * What a jump push's arm tracks read and what they are.
   */

  /*
   * What a jump push builds its arm tracks from.
   */
  export interface IJumpPushArmsScope {
    /*
     * The fixed entry snapshot supplying the push's initial values and rates.
     */
    entry: IAutoMovieMotionHumanEntryState;
  }

  /*
   * Both arms' readers.
   */
  export interface IJumpPushArmsArms {
    /*
     * The left arm.
     */
    left: IJumpPushArmsArm;

    /*
     * The right arm.
     */
    right: IJumpPushArmsArm;
  }

  /*
   * One arm's readers.
   */
  export interface IJumpPushArmsArm {
    /*
     * The upper arm's entered flexion rate, degrees per second; zero when
     * absent.
     */
    rate: number;

    /*
     * The upper-arm flexion at one current push sample, clinical degrees.
     */
    arm: (phase: jumpPush.IJumpPushPhase) => number;

    /*
     * How far the elbow stands from the jump's own elbow rule at one push
     * sample, clinical degrees: the run's bent elbow is carried out like its
     * shoulder, fading from its entered gap and gap rate to none at the
     * take-off, so the elbow is not straightened ahead of the arm swing.
     */
    elbow: (phase: jumpPush.IJumpPushPhase) => number;
  }
}
