import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieKinematicsSecondary } from "../../kinematics/AutoMovieKinematicsSecondary";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { poseKeys } from "../human-action/poseKeys";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/**
 * Carry the opening shape on the driver and project each world swing onto
 * the joint's clinical axes. See 2765abcd37, motion-compiler/physics/prepareFollow.ts.
 * The prepared oscillator supplies the response directly at the playback time.
 */
export function prepareFollow(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "follow" }>,
  rig: IRig,
  placement: Frame,
  entered: readonly IAutoMovieJointPose[],
  tracks: readonly { keys: Keys; stop: number }[],
): IAutoMovieResult<Keys, IAutoMovieCompilerFinding, null> {
  const { chain, driver, frequency, damping } = part.props;
  const { skeleton, resolve } = rig;
  const times = new Map(
    action.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = times.get(part.props.start) ?? NaN;
  const end = times.get(part.props.end) ?? NaN;
  const errors: IAutoMovieCompilerFinding[] = [];
  if (!chain.length) errors.push(...motionFailure("motion.follow", "parameter", 0,
    "at least one driven bone", "An empty chain cannot swing.", ["props", "chain"]).errors);
  for (const [i, bone] of chain.entries()) {
    const parent = chain[i - 1] ?? driver;
    if (rig.parents.get(bone) !== parent)
      errors.push(...motionFailure("motion.follow", "reference", bone, "a child of " + parent,
        "The chain must run outward from the driver.", ["props", "chain", i]).errors);
  }
  if (frequency === undefined) errors.push(...motionFailure("motion.follow", "service", null,
    "an authored frequency in hertz", "No sourced natural frequency is available.", ["props", "frequency"]).errors);
  else if (!(frequency > 0 &&
    Number.isFinite(frequency))) errors.push(...motionFailure("motion.follow",
    "parameter", frequency, "positive hertz", "The spring needs a restoring force.", ["props", "frequency"]).errors);
  if (damping === undefined) errors.push(...motionFailure("motion.follow", "service", null,
    "an authored damping ratio", "No sourced damping ratio is available.", ["props", "damping"]).errors);
  else if (!(damping >= 0 &&
    Number.isFinite(damping))) errors.push(...motionFailure("motion.follow",
    "parameter", damping, "a nonnegative ratio", "Negative damping adds energy.", ["props", "damping"]).errors);
  if (!(start < end &&
    Number.isFinite(end - start))) errors.push(...motionFailure("motion.follow",
    "timing", part.props.end, "a named end after the start", "The response needs a positive interval.", ["props", "end"]).errors);
  if (errors.length || frequency === undefined || damping === undefined)
    return { success: false, errors, value: null };
  if (!skeleton || !resolve || !rig.parents.has(driver)) return motionFailure("motion.follow", "reference",
    driver, "a posed driver", "The skeleton cannot place the chain.");

  const beneath = tracks.filter(
    ({ keys, stop }) => stop >= action.row.interval.start && keys.start < end,
  );
  const initial = new Map(entered.map((joint) => [joint.bone, joint]));
  function place(t: number) {
    const joints = new Map(initial);
    let root = placement;
    for (const { keys, stop } of beneath) {
      if (t < keys.start) continue;
      const state = keys.read(Math.min(stop, t), false);
      if (state.frame) root = state.frame;
      for (const joint of state.joints) joints.set(joint.bone, joint);
    }
    const bones = resolve!({
      skeleton: skeleton!.id,
      root: null,
      joints: [...joints.values()],
    });
    const compose = Rigid.prepareCompose(root);
    function frame(bone: Bone): Frame {
      const item = bones[Index[bone]]!;
      return compose({
        position: item.worldPosition,
        rotation: item.worldRotation,
      });
    }
    const { position, rotation } = frame(driver);
    const anchor: IAutoMovieTransform = {
      translation: position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
    return { frame, anchor, joints };
  }
  const opening = place(start);
  const opened = opening.frame(driver);
  const local = Rigid.prepareLocalPoint(opened);
  const last = chain[chain.length - 1]!;
  const children = skeleton.bones.filter((item) => item.parent === last)
    .map(({ bone }) => opening.frame(bone).position);
  const tip = children.length
    ? V.mean(children)
    : Rigid.preparePoint(opening.frame(last))({
        x: 0,
        y: V.length(
          skeleton.bones.find((item) => item.bone === last)!.rest.translation,
        ),
        z: 0,
      });
  const axes = K.skeletonJointAxes(
    skeleton,
    AutoMovieGeometryHumanoidJointAxes,
  );
  const links = chain.map((bone) => {
    const item = skeleton.bones.find((record) => record.bone === bone)!;
    const constraint = rig.human
      ? Rom.readJointRomConstraint(bone, item.constraint)
      : item.constraint;
    const decompose = K.prepareDecomposeJointRotation(
      axes[bone],
      AutoMovieHumanoidRestFrame[bone],
      { bone, constraint },
    );
    const clamp = Rig.prepareConstraintClamp(bone, constraint, () =>
      K.swingTwistRangeOf(bone, skeleton),
    );
    const carried = Q.multiply(
      Q.inverse(opened.rotation),
      opening.frame(bone).rotation,
    );
    return { bone, rest: item.rest.rotation, carried, clamp, decompose };
  });
  const response = AutoMovieKinematicsSecondary.prepare({
    start, end,
    // Body drive spacing from 2765abcd37, action-preparation/HUMAN_KEY_FINEST.ts.
    step: 1 / 60,
    root: local(opening.frame(chain[0]!).position),
    joints: chain.map((_, i) => ({
      tip: local(chain[i + 1] ? opening.frame(chain[i + 1]!).position : tip),
      frequency, damping, gravity: 0, radius: 0,
    })),
    anchor: (t) => t === start ? opening.anchor : place(t).anchor,
  });
  if (!response.success) return { success: false, value: null, errors: response.errors.flatMap((
    issue,
  ) =>
    motionFailure("motion.follow", issue.kind, last, issue.expected, issue.reason, ["props", "chain"]).errors) };
  const { sample } = response.value;
  const { share } = Sampling.prepareMinimumJerk();
  // The two default ramps each occupy a tenth of the window
  // (2765abcd37, motion-influence/HUMAN_INFLUENCE_RAMP.ts).
  const ramp = (end - start) / 10;
  return { success: true, value: {
    start, end, times: [start, start + ramp, end - ramp, end], rates: new Map(),
    relative: true, neutral: true, speed: 0, spin: 0,
    // A pose-curve speed certificate does not cover an oscillator.
    directTurn: () => false,
    read(t) {
      if (t <= start || t >= end) return { frame: null, joints: [] };
      const { anchor, joints } = place(t);
      const { segments } = sample(t, anchor);
      const weight = share(Math.min(t - start, end - t) / ramp);
      let parent = anchor.rotation;
      return { frame: null, joints: links.map((
        { bone, rest, carried, clamp, decompose },
        i,
      ) => {
        const world = Q.multiply(segments[i]!.swing, Q.multiply(anchor.rotation, carried));
        const angles = decompose(Q.normalize(Q.multiply(Q.inverse(Q.multiply(parent, rest)), world)));
        parent = world;
        const base = joints.get(bone);
        function blend(axis: "flexion" | "abduction" | "twist"): number {
          const from = base?.[axis] ?? AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
          return from + weight * (angles[axis] - from);
        }
        const joint = clamp({ bone, flexion: blend("flexion"), abduction: blend("abduction"), twist: blend("twist") });
        return { bone, flexion: joint.flexion ?? 0, abduction: joint.abduction ?? 0, twist: joint.twist ?? 0 };
      }) };
    },
  } };
}

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;
