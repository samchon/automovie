import {
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { measureRoll } from "./measureRoll";
import { rollContacts } from "./rollContacts";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const TURN: number = 2 * Math.PI;

/** A turn reached at a second, radians since the roll began. */
interface IMark {
  time: number;
  angle: number;
}

/** Radians from the back to each lying posture, towards the body's left. */
const LYING: Readonly<Partial<Record<string, number>>> = {
  supine: 0, prone: Math.PI, lateralLeft: Math.PI / 2, lateralRight: -Math.PI / 2,
};

/**
 * Roll a lying body about its long axis.
 *
 * The body rolls without slip on its convex profile, whose height and way are
 * closed forms. A turn in place keeps the pelvis over its spot, so there the
 * profile gives the height alone.
 */
export function prepareLongRoll(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "tumble" | "lieDown" }>,
  rig: IRig, entry: IAutoMovieRigidTransform, joints: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.tumble", "base", row.action, "a straight lying body and an ordered roll on level ground", reason);
  }
  const normal: IAutoMovieVector3 = Q.rotateVector(Q.inverse(entry.rotation), UP);
  // A turn about the vertical leaves this much of the unit normal by rounding alone.
  if (!rig.resolve || !rig.skeleton || row.entryBase !== "lying" || row.overlay !== null || Math.abs(normal.y) > Number.EPSILON * 16)
    return fail("The body's long axis must lie in the support plane.");
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] });
  const hips: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, "hips");
  const direction: IAutoMovieVector3 = V.cross(UP, normal);
  const profile = measureRoll(rig, bones, normal, direction);
  if (!hips || !profile?.spans.length || !(profile.distance > 0)) return fail("The body needs measured rolling solids and a pelvis.");
  const { spans, distance } = profile;
  const after: (angle: number) => number = Search.prepareFirstAfter(spans.length, (i: number): number => spans[i]!.end);
  const world: IAutoMovieVector3 = Q.rotateVector(entry.rotation, direction);
  const axis: IAutoMovieVector3 = Q.rotateVector(entry.rotation, UP);
  const offset: IAutoMovieVector3 = Q.rotateVector(entry.rotation, hips.position);
  const pelvis: IAutoMovieVector3 = V.add(entry.position, offset);
  const ground: number = entry.position.y - spans[0]!.point.cosine - spans[0]!.point.radius;
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }): [string, number] => [name, filmSecond]));
  const start: number | undefined = times.get(part.props.start);
  if (start === undefined) return fail("The roll has no start.");
  /** The angle of the body on entry, zero on the back. */
  const initial: number = Math.atan2(-normal.x, normal.z);
  const about: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle(UP);
  function rotation(angle: number): IAutoMovieQuaternion {
    return Q.multiply(entry.rotation, about(angle / Q.DEG2RAD));
  }
  function sample(angle: number): { height: number; travel: number; derivative: number } {
    const whole: number = Math.floor(angle / TURN);
    const rest: number = angle - whole * TURN;
    const { point, offset: begun } = spans[Math.min(after(rest), spans.length - 1)]!;
    const s: number = Math.sin(rest), c: number = Math.cos(rest);
    const derivative: number = point.sine * c - point.cosine * s;
    return { height: point.cosine * c + point.sine * s + point.radius,
      travel: whole * distance + begun - derivative + point.radius * rest, derivative };
  }

  const marks: IMark[] = [{ time: start, angle: 0 }];
  if (part.type === "lieDown") {
    if (part.props.on) return fail("A turn onto a named surface has no law yet.");
    for (const { posture, time: name, touches, balance } of part.props.route) {
      if (touches?.length) return fail("A lying body turns on its trunk, and no law bears it on stated touches.");
      if (balance === "free") return fail("A lying body rolls on its supports and does not fall into " + posture + ".");
      const time: number | undefined = times.get(name);
      const target: number | undefined = LYING[posture];
      const last: IMark = marks.at(-1)!;
      if (time === undefined || time <= last.time) return fail("The turns must follow each other in time.");
      if (target === undefined) return fail("A lying body does not turn over into the posture " + posture + ".");
      const change: number = target - initial - last.angle;
      marks.push({ time, angle: last.angle + Math.atan2(Math.sin(change), Math.cos(change)) });
    }
  } else {
    const { turns, slope, on, posture, risen, leave } = part.props;
    const end: number | undefined = times.get(part.props.end);
    if (end === undefined || end <= start) return fail("The roll must end after it starts.");
    if (slope || on || posture || risen || leave) return fail("A roll on a slope, about one part, in a new shape or up to standing has no law yet.");
    const angle: number | null = typeof turns === "number" ? turns * TURN : nearest(turns.to, turns.ends);
    if (!angle) return fail("The roll must turn the body.");
    marks.push({ time: end, angle });
  }
  if (marks.length < 2) return fail("The roll has no destination.");

  /** The angle that brings the pelvis nearest to a place in whole half turns. */
  function nearest(to: IAutoMovieVector3, ends: "supine" | "prone" | undefined): number | null {
    const target: number = V.dot(V.subtract(to, pelvis), world);
    let angle: number | null = null, best: number = Infinity;
    for (const phase of [0, Math.PI]) {
      if (ends && Math.cos(initial + phase) * (ends === "supine" ? 1 : -1) <= 0) continue;
      const arm: IAutoMovieVector3 = Q.rotateVector(rotation(phase), hips!.position);
      const first: number = sample(phase).travel + V.dot(V.subtract(arm, offset), world);
      const n: number = Math.round((target - first) / distance);
      const miss: number = Math.abs(target - first - n * distance);
      if (miss < best) {
        best = miss;
        angle = phase + n * TURN;
      }
    }
    return angle;
  }

  const support: Reader.IContact["support"] = { kind: "ground", height: ground };
  const contacts: Reader.IContact[] = [];
  function bear(name: Reader.IContact["part"], kind: Reader.IContact["kind"], from: number, to: number): void {
    if (from <= row.interval.end) contacts.push({ performer: row.performer, action: row.action, counterpart: null, part: name, kind, support,
      start: from, end: Math.min(to, row.interval.end) });
  }
  for (const [i, { time, angle }] of marks.entries()) {
    const facing: number = Math.cos(initial + angle);
    const last: boolean = i === marks.length - 1;
    bear(facing < -Math.abs(Math.sin(initial + angle)) ? "chest" : "back", "lie", time, last ? row.interval.end : time);
    if (last) continue;
    const next: IMark = marks[i + 1]!;
    for (const { part: name, start: from, end: to } of rollContacts(spans, { start: time, end: next.time, from: angle, to: next.angle }))
      bear(name, "pivot", from, to);
  }
  const knots: readonly number[] = marks.map(({ time }: IMark): number => time);
  const passed: (second: number) => number = Search.prepareFirstAfter(knots.length, (i: number): number => knots[i]!);
  function at(second: number): ITravelPose {
    const i: number = Math.min(Math.max(1, passed(second)), marks.length - 1);
    const a: IMark = marks[i - 1]!, b: IMark = marks[i]!;
    const u: number = Math.min(1, Math.max(0, (second - a.time) / (b.time - a.time)));
    const angle: number = a.angle + (b.angle - a.angle) * Unit.smoothstep(u);
    const rate: number = 6 * u * (1 - u) * (b.angle - a.angle) / (b.time - a.time);
    const turned: IAutoMovieQuaternion = rotation(angle);
    const { height, travel, derivative } = sample(angle);
    const arm: IAutoMovieVector3 = Q.rotateVector(turned, hips!.position);
    const angularVelocity: IAutoMovieVector3 = V.scale(axis, rate);
    const rolls: boolean = part.type === "tumble";
    const position: IAutoMovieVector3 = rolls ? V.addScaled(entry.position, world, travel) : V.subtract(pelvis, arm);
    const velocity: IAutoMovieVector3 = rolls ? V.scale(world, rate * height) : V.cross(arm, angularVelocity);
    return { root: { position: { ...position, y: ground + height }, rotation: turned },
      velocity: { ...velocity, y: rate * derivative }, angularVelocity, joints, limbs: {} };
  }
  return { success: true, value: { at, contacts, footfalls: [], knots } };
}
