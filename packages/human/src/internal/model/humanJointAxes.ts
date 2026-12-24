import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieHumanPoseDegreeChannel,
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieHumanJointTable,
  IAutoMovieJointAxes,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { HUMAN_POSE_FINGER_CHANNELS } from "../joint/pose-channels-data/HUMAN_POSE_FINGER_CHANNELS";
import { humanRigControlsBounds } from "../kinematics/rig-controls/humanRigControlsBounds";

/**
 * List the clinical axes of every joint that a pose can turn. Axis owners also
 * determine which paths a sparse pose reads.
 *
 * @param own Axes that a body's own bones have in place of the shared ones.
 */
export function humanJointAxes(
  own: ReadonlyMap<string, IAutoMovieJointAxes> = new Map(),
): Map<AutoMovieHumanJointName, IAutoMovieHumanJointTable.IAxis[]> {
  const byBone: Map<AutoMovieHumanJointName, IAutoMovieHumanJointTable.IAxis[]> = new Map();
  const measured: string = "Soucie et al. 2011, CDC reference table, ages 20–44, sex means averaged";
  const handbook: string = "Hendriks et al. 2020, AAOS reference arcs";
  function add(
    bone: AutoMovieHumanJointName & AutoMovieHumanoidBone,
    channel: "flexion" | "twist" | "abduction",
    path: AutoMovieHumanPoseDegreeChannel,
    source: string,
  ): void {
    const measuredAxes: IAutoMovieJointAxes | undefined = own.get(bone);
    const axes: IAutoMovieJointAxes =
      measuredAxes ??
        AutoMovieGeometryHumanoidJointAxes[bone] ??
        AutoMovieGeometryDefaultJointAxes;
    const frame: IAutoMovieAxisFrame | undefined = AutoMovieHumanoidRestFrame[bone]?.[channel];
    const limits: ReturnType<typeof humanRigControlsBounds> = humanRigControlsBounds(
      path,
    );
    const row: IAutoMovieHumanJointTable.IAxis = {
      path,
      channel,
      unit: "deg",
      neutral: frame?.neutral ?? 0,
      direction: AutoMovieGeometryVector3.scale(axes[channel], frame?.sign ?? 1),
      source: measuredAxes
        ? "The body's own bone in the VRM 1.0 T-pose, and AutoMovieHumanoidRestFrame"
        : "VRM 1.0 T-pose, AutoMovieGeometryHumanoidJointAxes and AutoMovieHumanoidRestFrame",
      range: { min: limits.minimum, max: limits.maximum, source },
    };
    const entries: IAutoMovieHumanJointTable.IAxis[] = byBone.get(bone) ?? [];
    entries.push(row);
    byBone.set(bone, entries);
  }
  for (const side of ["left", "right"] as const) {
    // The distal arm convention is qAbduction * qFlexion * qTwist.
    add(
      `${side}UpperArm`,
      "abduction",
      `arms.${side}.shoulder.abduction`,
      handbook + ", adduction added by Hendriks et al.",
    );
    add(
      `${side}UpperArm`,
      "flexion",
      `arms.${side}.shoulder.flexion`,
      measured + " / " + handbook,
    );
    add(`${side}LowerArm`, "flexion", `arms.${side}.elbow.flexion`, measured);
    add(`${side}LowerArm`, "twist", `arms.${side}.forearm.pronation`, measured);
    add(`${side}Hand`, "flexion", `arms.${side}.wrist.flexion`, handbook);
    add(
      `${side}ThumbMetacarpal`,
      "abduction",
      `arms.${side}.hand.thumb.cmcAbduction`,
      "Hendriks et al. 2020, Supplementary Digital Content 1, added thumb abduction",
    );
    add(
      `${side}ThumbProximal`,
      "flexion",
      `arms.${side}.hand.thumb.mcpFlexion`,
      handbook,
    );
    add(
      `${side}ThumbDistal`,
      "flexion",
      `arms.${side}.hand.thumb.ipFlexion`,
      handbook,
    );
    add(`${side}UpperLeg`, "flexion", `legs.${side}.hip.flexion`, measured);
    add(`${side}UpperLeg`, "abduction", `legs.${side}.hip.abduction`, handbook);
    add(`${side}LowerLeg`, "flexion", `legs.${side}.knee.flexion`, measured);
    add(`${side}Foot`, "flexion", `legs.${side}.ankle.dorsiflexion`, measured);
    for (const [digit, name] of HUMAN_POSE_FINGER_CHANNELS) {
      add(
        `${side}${name}Proximal`,
        "flexion",
        `arms.${side}.hand.${digit}.mcpFlexion`,
        handbook,
      );
      add(
        `${side}${name}Intermediate`,
        "flexion",
        `arms.${side}.hand.${digit}.pipFlexion`,
        handbook,
      );
      add(
        `${side}${name}Distal`,
        "flexion",
        `arms.${side}.hand.${digit}.dipFlexion`,
        handbook,
      );
    }
  }
  return byBone;
}
