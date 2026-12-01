import { AutoMovieEngineRigidTransform, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../posture/internal/humanPostureHeading";

/**
 * Read what a performer's own segments measure: how long its arm and leg are,
 * where a joint lies on its upright trunk and how high the floor under it is.
 *
 * Use it to size a template from the body, such as a stride by the leg or a
 * distance by the arm. These are the rig's lengths, not what a joint range
 * lets the body reach: to see whether a target is within reach, use
 * `AutoMovieMotionHumanReach.measure`. Skill and seed change nothing here.
 */
export namespace AutoMovieMotionHumanMeasure {
  /**
   * Measure the straight arm from the shoulder joint.
   *
   * Follows the segment chain of Winter, _Biomechanics and Motor Control of
   * Human Movement_ (4th ed., ch. 4), as Unity `HumanDescription` sums it for an
   * avatar's arm.
   *
   * @param body The performer's body.
   * @param to Where the arm ends: at the wrist joint, at the middle of the
   *   palm, or at the tip of the hand; the wrist when absent.
   * @returns Metres.
   */
  export function arm(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    to: "wrist" | "palm" | "tip" = "wrist",
  ): number {
    const measure: IAutoMovieBodyMeasure = body.measure;
    const wrist: number = measure.upperArm + measure.forearm;
    if (to === "wrist") return wrist;
    return wrist + (to === "palm" ? measure.hand / 2 : measure.hand);
  }

  /**
   * Measure the straight leg from the hip joint.
   *
   * Follows the same segment chain as `arm`.
   *
   * @param body The performer's body.
   * @param to Where the leg ends: at the ankle joint, or at the sole under it;
   *   the ankle when absent.
   * @returns Metres.
   */
  export function leg(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    to: "ankle" | "sole" = "ankle",
  ): number {
    const measure: IAutoMovieBodyMeasure = body.measure;
    const ankle: number = measure.thigh + measure.shank;
    return to === "ankle" ? ankle : ankle + measure.ankleHeight;
  }

  /**
   * Place a joint's rest position on a posture's root: where the hips, or a
   * shoulder of the unbent trunk, stand under the posture's heading, pitch and
   * roll.
   *
   * It reads the root alone and no joint angle. For a joint of a bent trunk,
   * resolve the posture (`AutoMovieMotionHumanPose.resolve`) and read its
   * bones. The place is the rest position in the root's frame, as three.js
   * `Object3D.localToWorld` composes it.
   *
   * @param body The performer's body.
   * @param posture The posture's root and attitude.
   * @param bone The joint's bone; the hips when absent.
   * @returns The joint, world metres.
   */
  export function joint(
    body: Pick<IAutoMovieMotionHumanBody, "rest">,
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
    bone: AutoMovieHumanoidBone = "hips",
  ): IAutoMovieVector3 {
    return AutoMovieEngineRigidTransform.point(
      { position: posture.root, rotation: humanPostureHeading(posture) },
      body.rest[AutoMovieEngineBoneIndex[bone]]!,
    );
  }

  /**
   * Measure the height of the floor the entered feet stand on: under the lower
   * ankle.
   *
   * @param body The performer's body.
   * @param feet The entry's feet (`entry.feet`).
   * @returns World metres.
   */
  export function floor(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    feet: IAutoMovieMotionHumanEntryState["feet"],
  ): number {
    return (
      Math.min(feet.left.ankle.y, feet.right.ankle.y) - body.measure.ankleHeight
    );
  }
}
