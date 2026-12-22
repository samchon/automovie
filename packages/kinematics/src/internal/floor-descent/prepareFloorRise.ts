import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { freeSpans } from "../human-support/freeSpans";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorStage } from "./IFloorStage";
import { declaredBearing } from "./declaredBearing";
import { enteredBearings } from "./enteredBearings";
import { floorAttitude } from "./floorAttitude";
import { prepareFloorTrack } from "./prepareFloorTrack";

type Contact = Support.IStance<string>["contacts"][number];

/** Declared contacts over one part of the clock. */
interface IHeld {
  start: number;
  end: number;
  bearing: IFloorBearing;
}

/** A declared posture on the clock. */
interface IKey {
  second: number;
  rotation: IAutoMovieQuaternion;
  joints: Joints.Angles;

  /** Whether the body may tip there. */
  free: boolean;
}

/**
 * Rise from the floor through the declared stances to standing.
 *
 * Soles bear where the body will stand, so the way ends exactly in `standing`.
 *
 * @param standing The root of the body once it stands.
 */
export function prepareFloorRise(
  input: ISupportInput, props: Support<string>["props"], standing: IAutoMovieRigidTransform,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, times, rig, joints, root, end } = input;
  const { start } = row.interval;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.getUp", "base", row.action,
      "a measured rise from ground through authored stances", reason, ["props", "stances"]);
  }
  if (!rig.resolve || !rig.skeleton) return fail("The rise requires an articulated rig.");
  const rest: IAutoMovieResolvedBones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const stand: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(standing);

  function bear({ effector, target }: Contact): IFloorBearing | undefined {
    if (target) return declaredBearing(effector, input.station(target)?.frame.position);
    const bearing: IFloorBearing | undefined = declaredBearing(effector);
    const sole: IAutoMovieRigidTransform | undefined = bearing?.site.startsWith("sole") ? rigSite(rig, rest, bearing.site) : undefined;
    return bearing && sole ? { ...bearing, at: stand(sole.position) } : bearing;
  }
  const held: IHeld[] = [];
  const marks: Set<number> = new Set();
  function hold(contact: Contact, from: number | undefined, to: number | undefined): string | undefined {
    // The soles of a rise lie as the body will stand, and its limbs go straight from place to place.
    for (const field of ["apex", "heading", "travel"] as const)
      if (contact[field] !== undefined) return `The rise from the floor has no law for "${field}".`;
    const bearing: IFloorBearing | undefined = bear(contact);
    if (!bearing) return "The rise has no bearing for a declared " + contact.effector.type + ".";
    if (from === undefined || to === undefined || !(start <= from && from < to && to <= end))
      return "A bearing needs resolved, ordered endpoints on the rising action.";
    held.push({ bearing, start: from, end: to });
    return undefined;
  }
  if (props.contacts) for (const { start: a, end: b, ...contact } of props.contacts) {
    const from: number | undefined = a === undefined ? start : times.get(a), to: number | undefined = b === undefined ? end : times.get(b);
    const error: string | undefined = hold(contact, from, to);
    if (error) return fail(error);
    if (a !== undefined) marks.add(from!);
    if (b !== undefined) marks.add(to!);
  } else for (const [i, { time, contacts }] of (props.stances ?? []).entries()) {
    const next = props.stances![i + 1];
    const from: number | undefined = times.get(time), to: number | undefined = next ? times.get(next.time) : end;
    if (from === undefined || !(start < from && from <= end)) return fail("Stance instants must strictly increase.");
    marks.add(from);
    // The last stance may be reached as the action ends.
    if (from === end) for (const contact of contacts) {
      const bearing: IFloorBearing | undefined = bear(contact);
      if (!bearing) return fail("The rise has no bearing for a declared " + contact.effector.type + ".");
      held.push({ bearing, start: end, end });
    } else for (const contact of contacts) {
      const error: string | undefined = hold(contact, from, to);
      if (error) return fail(error);
    }
  }
  if (!held.length || props.keys?.[0]?.posture !== "entered") return fail("The rise needs its stances and the entered posture.");

  // What was bent on entry straightens unless a posture states it.
  const neutral: Joints.Angles = {};
  for (const { bone } of joints) {
    const frame = AutoMovieHumanoidRestFrame[bone];
    neutral[bone] = [frame?.flexion?.neutral ?? 0, frame?.abduction?.neutral ?? 0, frame?.twist?.neutral ?? 0];
  }
  const entered: Joints.Angles = {};
  for (const { bone, flexion, abduction, twist } of joints) {
    const [a, b, c]: readonly number[] = neutral[bone] as readonly number[];
    entered[bone] = [flexion ?? a!, abduction ?? b!, twist ?? c!];
  }
  function isFree({ balance = props.balance }: NonNullable<Support<string>["props"]["keys"]>[number]): boolean {
    return balance === "free";
  }
  const keys: IKey[] = [{ second: start, rotation: root.rotation, joints: entered, free: isFree(props.keys[0]) }];
  for (const key of props.keys.slice(1)) {
    const second: number | undefined = times.get(key.time);
    const posture = supportPosture(key, new Map(), rig.parents, rig);
    if (second === undefined || !(second > keys.at(-1)!.second) || !posture) return fail("The postures must follow each other in time.");
    keys.push({ second, rotation: floorAttitude(standing.rotation, posture.yaw, posture.pitch, posture.roll),
      joints: { ...neutral, ...posture.joints }, free: isFree(key) });
  }
  if (keys.at(-1)!.second < end) keys.push({ ...keys.at(-1)!, second: end });

  /** The posture at a second, on the straight way between two keys where a support changes between them. */
  function posture(second: number): Pick<IKey, "rotation" | "joints"> {
    const i: number = keys.findIndex((key: IKey): boolean => key.second >= second);
    const to: IKey = keys[i]!;
    if (to.second === second) return to;
    const from: IKey = keys[i - 1]!;
    const share: number = (second - from.second) / (to.second - from.second);
    const mixed: Joints.Angles = {};
    for (const bone of new Set([...Object.keys(from.joints), ...Object.keys(to.joints)] as Bone[])) {
      const a = (from.joints[bone] ?? [0, 0, 0]) as readonly number[], b = (to.joints[bone] ?? [0, 0, 0]) as readonly number[];
      mixed[bone] = [a[0]! + (b[0]! - a[0]!) * share, a[1]! + (b[1]! - a[1]!) * share, a[2]! + (b[2]! - a[2]!) * share];
    }
    return { rotation: Q.prepareSlerp(from.rotation, to.rotation)(share), joints: mixed };
  }
  const seconds: number[] = [...new Set([...keys.map(({ second }: IKey): number => second), ...marks])].sort((a, b): number => a - b);
  // A stance that is reached as the action ends replaces the one before it.
  const arrived: boolean = held.some((item: IHeld): boolean => item.start === end);
  const stages: IFloorStage[] = seconds.map((second: number): IFloorStage => {
    const first: boolean = second === start, last: boolean = second === end;
    const bearings: IFloorBearing[] = held.filter((item: IHeld): boolean => last ? item.end === end && (!arrived || item.start === end)
      : item.start <= second && second < item.end).map(({ bearing }: IHeld): IFloorBearing => bearing);
    return { ...posture(second), second,
      bearings: first && !bearings.length ? enteredBearings(rig, input.entry) : bearings,
      ...(first ? { root: root.position } : last ? { root: standing.position } : {}) };
  });
  if (stages.some(({ bearings }: IFloorStage, i: number): boolean => i > 0 && !bearings.length))
    return fail("A gap between contact windows leaves the rise unsupported.");
  const unbalanced: IAutoMovieMotionInterval[] = freeSpans(keys);
  return prepareFloorTrack(input, { stages, floor: standing.position.y,
    support: { kind: "ground", height: standing.position.y }, ...(unbalanced.length ? { unbalanced } : {}) });
}
