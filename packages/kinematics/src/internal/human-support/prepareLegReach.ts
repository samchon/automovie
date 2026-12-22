import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { keepBearing } from "./keepBearing";
import { leanShin } from "./leanShin";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** The two joints of the leg that lay the shin down. */
interface IKnot {
  second: number;
  joints: readonly [IAutoMovieJointPose, IAutoMovieJointPose];
}

/**
 * Lay the front of a seated body's shin on a place of the same body.
 *
 * The seat and the other foot stay. The leg has a posture at every touch and goes
 * from one to the next at minimum jerk, and the touching point is pinned to the
 * place, which its own bone carries.
 */
export function prepareLegReach(
  input: ISupportInput,
  { props }: Extract<IHumanAction.Part, { type: "reachLeg" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { rig, row: { performer, action, entry: opens, entryBase, interval }, times, root, bones, joints, end, entry } = input;
  const { side, stages } = props;
  function fail(kind: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.reachLeg", kind, side, "a stationary seat and measured shin goals", reason);
  }
  if (entryBase !== "seated" || props.knee || props.fold !== undefined || props.shift || !stages.length)
    return fail("service", "The requested leg trajectory needs a different support or bend law.");
  const upper = `${side}UpperLeg` as const, lower = `${side}LowerLeg` as const, foot = `${side}Foot` as const;
  const hip: IAutoMovieResolvedBone | null | undefined = bones[Index[upper]];
  const shank: IAutoMovieResolvedBone | null | undefined = bones[Index[lower]];
  const ankle: IAutoMovieResolvedBone | null | undefined = bones[Index[foot]];
  const radius: number | undefined = rig.measures?.get("shankRadius");
  const fit: ReturnType<typeof prepareLimbFit> = prepareLimbFit(rig, `${side}Leg`, true);
  if (!hip || !shank || !ankle || !radius || !fit) return fail("reference", "Missing shank dimensions.");
  const start: number | undefined = props.start === undefined ? opens : times.get(props.start);
  if (start === undefined || start < opens || start >= end) return fail("timing", "Invalid leg launch.");

  const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(root);
  const knee: IAutoMovieVector3 = world(shank.worldPosition);
  const thigh: number = V.distance(hip.worldPosition, shank.worldPosition);
  const shin: number = V.distance(shank.worldPosition, ankle.worldPosition);
  const distal: IAutoMovieVector3 = Rigid.prepareLocalPoint(Rigid.bone(shank))(ankle.worldPosition);
  function read(bone: AutoMovieHumanoidBone, pose: readonly IAutoMovieJointPose[]): IAutoMovieJointPose {
    return pose.find((joint: IAutoMovieJointPose): boolean => joint.bone === bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 };
  }
  const entered: IKnot["joints"] = [read(upper, joints), read(lower, joints)];
  const knots: IKnot[] = [{ second: start, joints: entered }];
  const contacts: Reader.IContact[] = keepBearing(input, foot);
  const pins: IBodyPin[] = [];
  for (const stage of stages) {
    if (stage.type !== "goal" || stage.touch || stage.fixedWrist || stage.goal.effector.type !== "shin" ||
        stage.goal.effector.side !== side || stage.goal.target.type !== "site" ||
        (stage.goal.target.entity ?? performer) !== performer || stage.goal.freedom || stage.goal.setback ||
        stage.goal.retreat || stage.goal.approach || stage.goal.tolerance || stage.goal.margin || stage.goal.delay)
      return fail("service", "The leg goal needs a stationary shin contact.");
    const { goal: { effector: { at: fraction }, target, offset, align } } = stage;
    const bone: AutoMovieHumanoidBone | undefined = rig.sites.get(target.site)?.bone;
    if (!bone) return fail("reference", "Missing shin target site.");
    for (let link: AutoMovieHumanoidBone | null = bone; link; link = rig.parents.get(link) ?? null)
      if (link === upper) return fail("reference", "The shin needs an independent body site.");
    const from: number | undefined = times.get(stage.start), to: number | undefined = stage.end === undefined ? from : times.get(stage.end);
    if (from === undefined || to === undefined || knots.at(-1)!.second >= from || from > to || to > end)
      return fail("timing", "Invalid leg contact window.");
    if (fraction === undefined) return fail("service", "The contact needs a declared point along the shin.");
    if (fraction < 0 || fraction > 1) return fail("range", "The site lies outside the shin.");
    const frame: IAutoMovieRigidTransform | undefined = input.station(target)?.frame;
    if (!frame) return fail("reference", "Missing target frame.");
    const { position: place, rotation }: IAutoMovieRigidTransform = offset ? Rigid.prepareCompose(frame)(offset) : frame;
    const leant: ReturnType<typeof leanShin> = leanShin({ hip: world(hip.worldPosition), place, thigh, shin,
      along: fraction * shin, ahead: radius, knee,
      facing: Q.rotateVector(rotation, { x: 0, y: align === "frame" ? 1 : -1, z: 0 }) });
    const fitted: ReturnType<typeof fit> = fit(root, { skeleton: rig.skeleton!.id, root: null, joints: [...joints] }, bones,
      { point: leant.ankle, bend: V.addScaled(world(hip.worldPosition), leant.bend, thigh), reach: "along" }, action);
    if (!fitted.success) return { ...fitted, value: null };
    const laid: IKnot["joints"] = [read(upper, fitted.value.pose.joints), read(lower, fitted.value.pose.joints)];
    knots.push({ second: from, joints: laid });
    if (from === to) continue;
    knots.push({ second: to, joints: laid });
    // The touch loads nothing outside of the body, so the pin holds it and no bearing.
    contacts.push({ performer, action, counterpart: performer, part: lower, start: from, end: to, kind: "bear", load: 0,
      support: { kind: "person", subject: performer, type: "bone", bone } });
    const pinned: IBodyPin.IPlace = { position: place, rotation: null, reach: "exact",
      terms: { free: [], span: null, on: { performer, bone } } };
    pins.push({ performer, action, bone: lower, start: from, end: to, at: (): IBodyPin.IPlace => pinned,
      local: { position: V.add(V.scale(distal, fraction), { x: 0, y: 0, z: radius }), rotation: Q.identity() } });
  }
  const plant: Reader.IContact | undefined = entry.find((contact: Reader.IContact): boolean => contact.part === foot && contact.counterpart === null);
  if (plant && interval.start < start) contacts.push({ ...plant, action, start: interval.start, end: start });
  if (props.back !== undefined) {
    const back: number | undefined = times.get(props.back);
    if (back === undefined || knots.at(-1)!.second >= back || back > end) return fail("timing", "Invalid plant return.");
    knots.push({ second: back, joints: entered });
    if (plant && back < end) contacts.push({ ...plant, action, start: back, end });
  }

  const others: readonly IAutoMovieJointPose[] = joints.filter(({ bone }: IAutoMovieJointPose): boolean => bone !== upper && bone !== lower);
  const rest: ReturnType<typeof Sampling.prepareMinimumJerk> = Sampling.prepareMinimumJerk();
  function at(second: number): ITravelPose {
    const k: number = knots.findIndex((knot: IKnot): boolean => knot.second >= second);
    const b: IKnot = knots.at(k)!, a: IKnot = knots[k - 1] ?? b;
    const share: number = a === b || second >= b.second ? 1 : rest.share((second - a.second) / (b.second - a.second));
    const moved: IAutoMovieJointPose[] = b.joints.map((joint: IAutoMovieJointPose, i: number): IAutoMovieJointPose => {
      const before: IAutoMovieJointPose = a.joints[i]!;
      function mix(axis: "flexion" | "abduction" | "twist"): number {
        const from: number = before[axis] ?? 0;
        return from + share * ((joint[axis] ?? 0) - from);
      }
      return { bone: joint.bone, flexion: mix("flexion"), abduction: mix("abduction"), twist: mix("twist") };
    });
    return { root, velocity: ZERO, angularVelocity: ZERO, joints: [...others, ...moved], limbs: {} };
  }
  return { success: true, value: { contacts, pins, footfalls: [], knots: knots.map(({ second }: IKnot): number => second), at } };
}
