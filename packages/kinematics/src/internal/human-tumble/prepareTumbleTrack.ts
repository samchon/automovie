import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { ITumbleClock } from "./ITumbleClock";

const turn = 2 * Math.PI;
const axis = { x: 1, y: 0, z: 0 };
const pitch = Q.prepareAxisAngle(axis);
const zero = { x: 0, y: 0, z: 0 };

export function prepareTumbleTrack(
  clock: ITumbleClock, action: IHumanAction, part: Extract<IHumanAction.Part, { type: "tumble" }>,
  rig: IRig, placement: Frame, entered: readonly Joint[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action: name, instants, interval } = action.row;
  const { entry, exit, turns, envelope } = clock;
  const fail = (reason: string) => motionFailure(
    "motion.tumble",
    "base",
    name,
    "a measured standing tuck, roll and rise",
    reason,
  );
  const geometry = rig.geometry ?? rig.segments;
  const { resolve, skeleton } = rig;
  if (!resolve || !skeleton || !geometry ||
      V.distance(placement.position, entry.position) > Film.FILM_REFINEMENT ||
      Q.angle(placement.rotation, entry.rotation) > Film.FILM_REFINEMENT_ANGLE)
    return fail("The rolling origin does not match the measured stance.");
  const times = new Map(
    instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const leave = times.get(part.props.leave ?? part.props.start);
  const start = times.get(part.props.start), end = times.get(part.props.end);
  const risen = times.get(part.props.risen!);
  if (leave === undefined || start === undefined || end === undefined || !risen ||
      !(leave < start && start < end && end < risen))
    return fail("The tuck, turn and recovery need ordered instants.");
  const duration = end - start;
  const middle = times.get("over") ?? start + duration / 2;
  if (!(start < middle &&
    middle < end))
    return fail("The inverted posture must occur during the turn.");
  const sign = Math.sign(turns), count = Math.abs(turns);
  const { spans, distance } = envelope;
  if (count * spans.length + 5 > 0xffffffff)
    return fail("The contact clock exceeds the representable number of support intervals.");
  const after = Search.prepareFirstAfter(spans.length, (i) => spans[i]!.end);
  const world = Rigid.prepareCompose(entry);
  const spin = Q.rotateVector(entry.rotation, axis);
  const support = { kind: "ground" as const, height: entry.position.y };
  const contacts: Reader.IContact[] = [];
  const knots = [leave, start, middle, end, risen];
  function pivot(part: Reader.IContact["part"], from: number, to: number) {
    if (from < interval.end && from < to) contacts.push({ performer, action: name, part, support,
      counterpart: null, start: from, end: Math.min(to, interval.end), kind: "pivot" });
  }
  // A fractional linear time change passes through the authored crown instant
  // without stopping there. Invert smoothstep analytically for contact times.
  const a = end - middle, b = middle - start;
  for (const foot of ["leftFoot", "rightFoot"] as const)
    pivot(foot, leave, start);
  let from = start;
  for (let i = 0; i < count; ++i) for (const [index, span] of spans.entries()) {
    const share = (i + span.end / turn) / count;
    const u = 0.5 + Math.sin(Math.asin(2 * share - 1) / 3);
    const to = share === 1
      ? end
      : start + duration * b * u / (a * (1 - u) + b * u);
    if (to < end) knots.push(to);
    if (spans[index + 1]?.point.part === span.point.part) continue;
    pivot(span.point.part, from, to);
    from = to;
  }
  for (const foot of ["leftFoot", "rightFoot"] as const)
    pivot(foot, end, risen);

  const tucked = new Map(clock.joints.map((joint) => [joint.bone, joint]));
  const prior = new Map(entered.map((joint) => [joint.bone, joint]));
  const channels = [...new Set([...tucked.keys(), ...prior.keys()])].map((
    bone,
  ) => {
    const base = AutoMovieHumanoidRestFrame[bone];
    const before = prior.get(bone), target = tucked.get(bone);
    function axis(name: "flexion" | "abduction" | "twist") {
      const neutral = base?.[name]?.neutral ?? 0;
      const start = before?.[name] ?? neutral;
      const delta = (target?.[name] ?? neutral) - start;
      return (share: number) => start + share * delta;
    }
    const x = axis("flexion"), y = axis("abduction"), z = axis("twist");
    return (s: number): Joint => ({ bone, flexion: x(s), abduction: y(s), twist: z(s) });
  });
  const rest = channels.map((read) => read(0));
  const tuck = channels.map((read) => read(1));
  const pose = (joints: Joint[]) => resolve({
    skeleton: skeleton.id,
    root: null,
    joints,
  });
  const ankles = (bones: ReturnType<typeof pose>) => {
    const left = rigSite(rig, bones, "leftFoot"), right = rigSite(rig, bones, "rightFoot");
    return left && right && V.scale(V.add(left.position, right.position), 0.5);
  };
  const initial = ankles(pose(rest));
  if (!initial) return fail("The crouch requires both ankles.");
  const offset = V.subtract(initial, clock.folded);
  const solids = geometry.segments.map(({ bone, shapes }) => ({
    bone,
    bounds: shapes.map((shape) => Physics.preparePhysicalShapeBounds(shape)),
  }));
  const at = (second: number): ITravelPose => {
    if (second <= leave || second >= risen) return { root: second <= leave ? entry : exit,
      joints: rest, limbs: {}, velocity: zero, angularVelocity: zero };
    if (second < start || second > end) {
      const down = second < start;
      const share = Unit.smoothstep(
        down
          ? (second - leave) / (start - leave)
          : (risen - second) / (risen - end),
      );
      const joints = channels.map((read) => read(share));
      const bones = pose(joints);
      const shift = V.subtract(initial!, ankles(bones)!);
      let low = Infinity;
      for (const { bone, bounds } of solids) {
        const carrier = rigSite(rig, bones, bone)!;
        for (const read of bounds) low = Math.min(low, read(carrier).min.y);
      }
      return {
        root: world({
          position: {
            x: shift.x,
            y: -low,
            z: shift.z + (down ? 0 : turns * distance),
          },
          rotation: pitch(0),
        }),
        joints,
        limbs: {},
        velocity: null,
        angularVelocity: zero,
      };
    }
    const t = (second - start) / duration;
    const denominator = b * (1 - t) + a * t;
    const u = a * t / denominator;
    const rate = turn * count * 6 * u * (1 -
      u) * a * b /
      (duration *
      denominator ** 2);
    const cycles = count * Unit.smoothstep(u);
    const whole = Math.floor(cycles);
    const angle = (cycles - whole) * turn;
    const { point, offset: base } = spans[Math.min(
      after(angle),
      spans.length - 1,
    )]!;
    const c = Math.cos(angle), s = Math.sin(angle);
    const h = point.cosine * c + point.sine * s + point.radius;
    const derivative = point.sine * c - point.cosine * s;
    const travel = whole * distance + base - derivative + point.radius * angle;
    return {
      root: world({
        position: { x: offset.x, y: h, z: offset.z + sign * travel },
        rotation: pitch(sign * cycles * 360),
      }),
      joints: tuck,
      limbs: {},
      velocity: Q.rotateVector(entry.rotation, {
        x: 0,
        y: derivative * rate,
        z: sign * h * rate,
      }),
      angularVelocity: V.scale(spin, sign * rate),
    };
  };
  return {
    success: true,
    value: { at, contacts, footfalls: [], knots: knots.sort((x, y) => x - y) },
  };
}
