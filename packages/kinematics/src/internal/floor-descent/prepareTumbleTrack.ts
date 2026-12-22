import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { ITumbleClock } from "./ITumbleClock";

const TURN: number = 2 * Math.PI;
const AXIS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const pitch = Q.prepareAxisAngle(AXIS);

/**
 * Crouch into a tuck, roll head over heels without slip and stand up again.
 *
 * The feet carry the crouch and the rise. The tucked body rolls on its convex
 * profile, whose height and way are closed forms.
 */
export function prepareTumbleTrack(
  clock: ITumbleClock, action: IHumanAction, part: Extract<IHumanAction.Part, { type: "tumble" }>,
  rig: IRig, placement: IAutoMovieRigidTransform, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action: name, instants, interval } = action.row;
  const { entry, exit, turns, envelope } = clock;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.tumble", "base", name, "a measured standing tuck, roll and rise", reason);
  }
  const geometry = rig.geometry ?? rig.segments;
  const { resolve, skeleton } = rig;
  if (!resolve || !skeleton || !geometry ||
      V.distance(placement.position, entry.position) > Film.FILM_REFINEMENT ||
      Q.angle(placement.rotation, entry.rotation) > Film.FILM_REFINEMENT_ANGLE)
    return fail("The rolling origin does not match the measured stance.");
  const times: ReadonlyMap<string, number> = new Map(instants.map((instant): [string, number] => [instant.name, instant.filmSecond]));
  const leave: number | undefined = times.get(part.props.leave ?? part.props.start);
  const start: number | undefined = times.get(part.props.start), end: number | undefined = times.get(part.props.end);
  const risen: number | undefined = part.props.risen === undefined ? undefined : times.get(part.props.risen);
  if (leave === undefined || start === undefined || end === undefined || risen === undefined ||
      !(leave < start && start < end && end < risen))
    return fail("The tuck, turn and recovery need ordered instants.");
  const duration: number = end - start;
  const middle: number = times.get("over") ?? start + duration / 2;
  if (!(start < middle && middle < end)) return fail("The inverted posture must occur during the turn.");
  const sign: number = Math.sign(turns), count: number = Math.abs(turns);
  const { spans, distance } = envelope;
  if (count * spans.length + 5 > 0xffffffff)
    return fail("The contact clock exceeds the representable number of support intervals.");
  const after: (angle: number) => number = Search.prepareFirstAfter(spans.length, (i: number): number => spans[i]!.end);
  const world = Rigid.prepareCompose(entry);
  const spin: IAutoMovieVector3 = Q.rotateVector(entry.rotation, AXIS);
  const support: Reader.IContact["support"] = { kind: "ground", height: entry.position.y };
  const contacts: Reader.IContact[] = [];
  const knots: number[] = [leave, start, middle, end, risen];
  function pivot(bearing: Reader.IContact["part"], from: number, to: number): void {
    if (from < interval.end && from < to) contacts.push({ performer, action: name, part: bearing, support,
      counterpart: null, start: from, end: Math.min(to, interval.end), kind: "pivot" });
  }
  // A fractional linear time change passes through the authored crown instant
  // without stopping there. Invert smoothstep analytically for contact times.
  const a: number = end - middle, b: number = middle - start;
  for (const foot of ["leftFoot", "rightFoot"] as const) pivot(foot, leave, start);
  let from: number = start;
  for (let i: number = 0; i < count; ++i) for (const [index, span] of spans.entries()) {
    const share: number = (i + span.end / TURN) / count;
    const u: number = 0.5 + Math.sin(Math.asin(2 * share - 1) / 3);
    const to: number = share === 1 ? end : start + duration * b * u / (a * (1 - u) + b * u);
    if (to < end) knots.push(to);
    if (spans[index + 1]?.point.part === span.point.part) continue;
    pivot(span.point.part, from, to);
    from = to;
  }
  for (const foot of ["leftFoot", "rightFoot"] as const) pivot(foot, end, risen);

  const tucked: ReadonlyMap<Bone, IAutoMovieJointPose> = new Map(clock.joints.map((joint): [Bone, IAutoMovieJointPose] => [joint.bone, joint]));
  const prior: ReadonlyMap<Bone, IAutoMovieJointPose> = new Map(entered.map((joint): [Bone, IAutoMovieJointPose] => [joint.bone, joint]));
  const channels = [...new Set([...tucked.keys(), ...prior.keys()])].map((bone: Bone) => {
    function channel(axis: "flexion" | "abduction" | "twist"): (share: number) => number {
      const neutral: number = AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
      const first: number = prior.get(bone)?.[axis] ?? neutral;
      const delta: number = (tucked.get(bone)?.[axis] ?? neutral) - first;
      return (share: number): number => first + share * delta;
    }
    const x = channel("flexion"), y = channel("abduction"), z = channel("twist");
    return (s: number): IAutoMovieJointPose => ({ bone, flexion: x(s), abduction: y(s), twist: z(s) });
  });
  const rest: IAutoMovieJointPose[] = channels.map((read): IAutoMovieJointPose => read(0));
  const tuck: IAutoMovieJointPose[] = channels.map((read): IAutoMovieJointPose => read(1));
  function pose(joints: IAutoMovieJointPose[]): IAutoMovieResolvedBones {
    return resolve!({ skeleton: skeleton!.id, root: null, joints });
  }
  function ankles(bones: IAutoMovieResolvedBones): IAutoMovieVector3 | undefined {
    const left = rigSite(rig, bones, "leftFoot"), right = rigSite(rig, bones, "rightFoot");
    return left && right && V.scale(V.add(left.position, right.position), 0.5);
  }
  const initial: IAutoMovieVector3 | undefined = ankles(pose(rest));
  if (!initial) return fail("The crouch requires both ankles.");
  const offset: IAutoMovieVector3 = V.subtract(initial, clock.folded);
  const solids = geometry.segments.map(({ bone, shapes }) => ({
    bone, bounds: shapes.map((shape) => Physics.preparePhysicalShapeBounds(shape)),
  }));
  function at(second: number): ITravelPose {
    if (second <= leave! || second >= risen!) return { root: second <= leave! ? entry : exit,
      joints: rest, limbs: {}, velocity: ZERO, angularVelocity: ZERO };
    if (second < start! || second > end!) {
      const down: boolean = second < start!;
      const share: number = Unit.smoothstep(down ? (second - leave!) / (start! - leave!) : (risen! - second) / (risen! - end!));
      const joints: IAutoMovieJointPose[] = channels.map((read): IAutoMovieJointPose => read(share));
      const bones: IAutoMovieResolvedBones = pose(joints);
      const shift: IAutoMovieVector3 = V.subtract(initial!, ankles(bones)!);
      let low: number = Infinity;
      for (const { bone, bounds } of solids) {
        const carrier: IAutoMovieRigidTransform = rigSite(rig, bones, bone)!;
        for (const read of bounds) low = Math.min(low, read(carrier).min.y);
      }
      return { root: world({ position: { x: shift.x, y: -low, z: shift.z + (down ? 0 : turns * distance) },
        rotation: pitch(0) }), joints, limbs: {}, velocity: null, angularVelocity: ZERO };
    }
    const t: number = (second - start!) / duration;
    const denominator: number = b * (1 - t) + a * t;
    const u: number = a * t / denominator;
    const rate: number = TURN * count * 6 * u * (1 - u) * a * b / (duration * denominator ** 2);
    const cycles: number = count * Unit.smoothstep(u);
    const whole: number = Math.floor(cycles);
    const angle: number = (cycles - whole) * TURN;
    const { point, offset: base } = spans[Math.min(after(angle), spans.length - 1)]!;
    const c: number = Math.cos(angle), s: number = Math.sin(angle);
    const h: number = point.cosine * c + point.sine * s + point.radius;
    const derivative: number = point.sine * c - point.cosine * s;
    const travel: number = whole * distance + base - derivative + point.radius * angle;
    return { root: world({ position: { x: offset.x, y: h, z: offset.z + sign * travel },
      rotation: pitch(sign * cycles * 360) }), joints: tuck, limbs: {},
      velocity: Q.rotateVector(entry.rotation, { x: 0, y: derivative * rate, z: sign * h * rate }),
      angularVelocity: V.scale(spin, sign * rate) };
  }
  return { success: true, value: { at, contacts, footfalls: [], knots: knots.sort((x, y): number => x - y) } };
}
