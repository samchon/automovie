import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { poseKeys } from "./poseKeys";
import type { prepareLimbFit } from "./prepareLimbFit";

/** On a stationary base the return retraces the approach in joint space. */
export function prepareOpenPalm(
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachOpenPalmReturn" }>["props"],
  root: Frame,
  pose: IAutoMoviePose,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
): IAutoMovieResult<NonNullable<ReturnType<typeof poseKeys>>, IAutoMovieCompilerFinding, null> {
  const { side, time, holdEnd, target, setback } = props;
  if (target.type !== "world" || (setback !== undefined && setback !== 0))
    return motionFailure("motion.palm", "service", row.action, "a fixed world target without a setback",
      "This palm needs a moving frame or a separate straight approach.");
  const site = handSite(side, "palm");
  const palm = rig.sites.get(site);
  const bones = rig.resolve?.(pose);
  const elbow = bones?.[Index[`${side}LowerArm`]];
  if (!palm || palm.bone !== `${side}Hand` || !bones || !elbow)
    return motionFailure("motion.palm", "reference", site, "a measured palm on a posed arm",
      "The wrist-relative palm or the entered elbow is missing.");
  const digits = Object.values(digitChains(side)).flat();
  const angles: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of digits) {
    if (!rig.parents.has(bone)) return motionFailure("motion.palm", "reference", bone,
      "the complete digit chain", "The hand cannot open without this segment.");
    // The same Neutral-0 posture used by handShape.flat.
    angles[bone] = [0, 0, 0];
  }
  const wrist = Rigid.prepareParent(palm.frame)(target.transform);
  const result = fit(
    root,
    pose,
    bones,
    {
      point: wrist.position,
      rotation: wrist.rotation,
      reach: "exact",
      bend: Rigid.preparePoint(root)(elbow.worldPosition),
      contact: palm.frame.position,
    },
    row.action,
  );
  if (!result.success) return { ...result, value: null };
  const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  for (const { bone, flexion, abduction, twist } of result.value.pose.joints)
    if (bone === arm[0] || bone === arm[1] || bone === arm[2])
      angles[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  const key = (time: string, joints: IAutoMovieMotionHumanPosture["joints"]) => ({
    time,
    stop: true,
    posture: {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      limbs: {},
      joints,
    },
  });
  const keys = poseKeys(
    row,
    {
      frame: "entry",
      channels: [`${side}Arm`, `${side}Hand`],
      keys: [
        key("start", {}),
        key(time, angles),
        key(holdEnd, angles),
        key("end", {}),
      ],
    },
    root,
    pose.joints,
    [...arm, ...digits],
    Sampling.prepareMinimumJerk(),
  );
  return keys
    ? { success: true, value: keys }
    : motionFailure(
        "motion.palm",
        "timing",
        time,
        "ordered approach, hold and return intervals",
        "The hand has no complete return clock.",
      );
}
