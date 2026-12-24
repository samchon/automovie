import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { measureRoll } from "./measureRoll";

const up = { x: 0, y: 1, z: 0 };
const yaw = Q.prepareAxisAngle(up);
const tau = 2 * Math.PI;

/** A turn in place keeps the pelvis over its spot. A travelling log roll carries it by the support integral. */
export function prepareLongRoll(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "tumble" | "lieDown" }>,
  rig: IRig, entry: Frame, joints: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const fail = (reason: string) => motionFailure(
    "motion.tumble",
    "base",
    row.action,
    "a straight lying body and an ordered roll on level ground",
    reason,
  );
  const normal = Q.rotateVector(Q.inverse(entry.rotation), up);
  if (!rig.resolve || !rig.skeleton || row.entryBase !== "lying" || row.overlay !== null ||
      Math.abs(normal.y) > Number.EPSILON * 16)
    return fail("The body's long axis must lie in the support plane.");
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...joints],
  });
  const hips = rigSite(rig, bones, "hips");
  const direction = V.cross(up, normal);
  const profile = measureRoll(rig, bones, normal, direction);
  if (
    !hips ||
    !profile?.spans.length ||
    !(profile.distance > 0 &&
    Number.isFinite(profile.distance))
  )
    return fail("The body needs measured rolling solids and a pelvis.");
  const { spans, distance } = profile;
  const after = Search.prepareFirstAfter(spans.length, (i) => spans[i]!.end);
  const world = Q.rotateVector(entry.rotation, direction);
  const axis = Q.rotateVector(entry.rotation, up);
  const offset = Q.rotateVector(entry.rotation, hips.position);
  const pelvis = V.add(entry.position, offset);
  const ground = entry.position.y -
    spans[0]!.point.cosine -
    spans[0]!.point.radius;
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = times.get(part.props.start);
  if (start === undefined) return fail("Missing start of roll.");
  const segments = [{ angle: 0, time: start }];
  const initial = Math.atan2(-normal.x, normal.z);
  const rotation = (a: number) => Q.multiply(
    entry.rotation,
    yaw(a / Q.DEG2RAD),
  );
  function sample(angle: number) {
    const whole = Math.floor(angle / tau);
    const remainder = angle - whole * tau;
    const { point, offset } = spans[Math.min(
      after(remainder),
      spans.length - 1,
    )]!;
    const s = Math.sin(remainder), c = Math.cos(remainder);
    const derivative = point.sine * c - point.cosine * s;
    return {
      height: point.cosine * c + point.sine * s + point.radius,
      travel: whole * distance + offset - derivative + point.radius * remainder,
      derivative,
    };
  }
  if (part.type === "lieDown") {
    if (part.props.on) return fail("A changed support needs a transfer.");
    for (const stage of part.props.route) {
      const time = times.get(stage.time);
      const target = stage.posture === "supine"
        ? 0
        : stage.posture === "prone"
          ? Math.PI
          : stage.posture === "lateralLeft"
            ? Math.PI / 2
            : stage.posture === "lateralRight"
              ? -Math.PI / 2
              : undefined;
      const last = segments.at(-1)!;
      if (!time || time <= last.time || target === undefined)
        return fail("Invalid lying posture or turn time.");
      const change = target - initial - last.angle;
      segments.push({
        time,
        angle: last.angle + Math.atan2(Math.sin(change), Math.cos(change)),
      });
    }
  } else {
    const { turns, slope, on, posture, risen, leave } = part.props;
    const end = times.get(part.props.end);
    if (!end || end <= start || slope || on || posture || risen || leave)
      return fail("The log roll must retain the entered shape and horizontal floor.");
    let angle = 0;
    if (typeof turns === "number") {
      if (!Number.isSafeInteger(turns * 2) || !turns)
        return fail("Count nonzero whole half turns.");
      angle = turns * tau;
    } else {
      // Compare the nearest complete and inverted revolutions separately.
      const target = V.dot(V.subtract(turns.to, pelvis), world);
      let best = Infinity;
      for (const phase of [0, Math.PI]) {
        if (
          turns.ends &&
          Math.cos(initial + phase) * (turns.ends === "supine" ? 1 : -1) <= 0
        )
          continue;
        const arm = Q.rotateVector(rotation(phase), hips.position);
        const first = sample(phase).travel +
          V.dot(V.subtract(arm, offset), world);
        const n = Math.round((target - first) / distance);
        const miss = Math.abs(target - first - n * distance);
        if (miss < best) {
          best = miss;
          angle = phase + n * tau;
        }
      }
      if (!angle || !Number.isFinite(angle))
        return fail("The nearest admissible half turn must move the body.");
    }
    segments.push({ time: end, angle });
  }
  if (segments.length < 2) return fail("Missing destination of the turn.");
  const knots = segments.map(({ time }) => time);
  const contacts: Reader.IContact[] = [];
  const firstAfter = Search.prepareFirstAfter(knots.length, (i) => knots[i]!);
  for (const { angle, time } of segments) {
    if (time > row.interval.end) break;
    const facing = Math.cos(initial + angle);
    contacts.push({
      performer: row.performer,
      action: row.action,
      counterpart: null,
      kind: "lie",
      part: facing < -Math.abs(Math.sin(initial + angle)) ? "chest" : "back",
      support: { kind: "ground", height: ground },
      start: time,
      end: time === knots.at(-1) ? row.interval.end : time,
    });
  }
  function at(second: number): ITravelPose {
    const i = Math.min(Math.max(1, firstAfter(second)), segments.length - 1);
    const a = segments[i - 1]!, b = segments[i]!;
    const u = Math.min(1, Math.max(0, (second - a.time) / (b.time - a.time)));
    const angle = a.angle + (b.angle - a.angle) * Unit.smoothstep(u);
    const rate = 6 * u * (1 - u) * (b.angle - a.angle) / (b.time - a.time);
    const q = rotation(angle);
    const { height, travel, derivative } = sample(angle);
    const arm = Q.rotateVector(q, hips!.position);
    const angularVelocity = V.scale(axis, rate);
    const position = part.type === "tumble"
      ? V.addScaled(entry.position, world, travel)
      : V.subtract(pelvis, arm);
    const velocity = part.type === "tumble"
      ? V.scale(world, rate * height)
      : V.cross(arm, angularVelocity);
    return {
      root: { position: { ...position, y: ground + height }, rotation: q },
      velocity: { ...velocity, y: rate * derivative },
      angularVelocity,
      joints,
      limbs: {},
    };
  }
  return { success: true, value: { at, contacts, footfalls: [], knots } };
}
