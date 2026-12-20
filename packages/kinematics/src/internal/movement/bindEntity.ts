import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometrySpatialPath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import { channelValue } from "./channelValue";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareStridePose } from "./prepareStridePose";
import { prepareWheels } from "./prepareWheels";
import { publishFootfalls } from "./publishFootfalls";
import { sampleMove } from "./sampleMove";
import { sampleRoute } from "./sampleRoute";

const zero = { x: 0, y: 0, z: 0 };
const origin = { position: zero, rotation: { ...zero, w: 1 } };

export function bindEntity(
  clock: IEntityClock,
  model: IAutoMovieEntity | null,
  entry: Frame = origin,
  inputs: IEntityClock.IInputs = {},
): Moved.IBody | null {
  const { start, end, channels, source, instants } = clock;
  const course = source.type === "entity" ? source.course : undefined;
  const entity = model ? structuredClone(model) : undefined;
  const driven = new Set(channels.map((row) => row.link));
  const rig = entity ? prepareEntityRig(entity, driven) : null;
  if ((entity || channels.length) && !rig) return null;
  const signs = new Map<string, number>();
  if (rig && entity) {
    const joints = new Map(entity.rig.bones.map(({ bone, joint }) => [bone, joint]));
    for (const { link, axis, roll } of channels) {
      const joint = joints.get(link);
      if (roll && (joints.get(roll.along)?.type !== "prismatic" ||
          (joint?.type !== "continuous" && joint?.type !== "revolute"))) return null;
      if (!axis) continue;
      if (joint?.type !== "continuous" || !(V.length(axis) > 0)) return null;
      const placed = rig.prepared.links!([link])({ root: origin, links: {}, travels: {} })[link]!;
      const direction = Q.rotateVector(placed.rotation, V.normalize(joint.axis));
      const unit = V.normalize(axis);
      // One full turn of binary64 roundoff, as in Geometry's articulated axes.
      if (!(V.length(V.cross(direction, unit)) <= 2 * Math.PI * Number.EPSILON)) return null;
      signs.set(link, Math.sign(V.dot(direction, unit)));
    }
  }
  const surface = source.type === "vehicle" ? source.guide.surface : undefined;
  const wheels = source.type === "vehicle" && rig && clock.route
    ? prepareWheels(clock.route, rig.prepared, inputs.gear, surface?.type === "plane" ? surface.height : undefined, driven)
    : null;
  const stride = source.type === "legged" && clock.stride && rig
    ? prepareStridePose(source, clock.stride, rig.prepared, inputs.dimensions?.withersHeight!)
    : null;
  if ((source.type === "vehicle" && !wheels) || (source.type === "legged" && !stride)) return null;
  const path = course?.type === "path" ? AutoMovieGeometrySpatialPath.prepare(course.path) : null;
  if (course?.type === "path") {
    if (!path || (course.span !== undefined && !(course.span > 0 &&
      (course.path.closed ? course.span < path.length : course.span <= path.length)))) return null;
    const positions = "from" in course.run ? [course.run.from, course.run.to] : course.run.map((mark) => mark.distance);
    if (positions.some((x) => x < (course.path.closed ? 0 : course.span ?? 0) || x > path.length)) return null;
  }
  function limit(time: number): number {
    return Math.max(start, Math.min(end, time));
  }
  function distance(t: number): number {
    if (clock.path) return sampleMove(clock.path, t).value;
    if (course?.type !== "path" || "from" in course.run) return 0;
    const marks = course.run;
    let i: number = 0;
    let high: number = marks.length;
    while (i < high) {
      const mid: number = Math.floor((i + high) / 2);
      if (marks[mid]!.time <= t) i = mid + 1;
      else high = mid;
    }
    if (i === marks.length) return marks[i - 1]!.distance;
    if (!i) return marks[0]!.distance;
    const a = marks[i - 1]!;
    const b = marks[i]!;
    const u = (t - a.time) / (b.time - a.time);
    return (1 - u) * a.distance + u * b.distance;
  }
  function root(time: number): Frame {
    const t = limit(time);
    if (stride) return stride(t).root;
    if (wheels) return wheels.root(t);
    if (clock.route) return sampleRoute(clock.route, t).frame;
    if (course?.type === "translation") return {
      position: V.addScaled(course.frame.position, course.velocity, t), rotation: { ...course.frame.rotation },
    };
    if (course?.type === "path" && path) {
      const d = distance(t);
      const frame = path.at(d);
      if (course.span) {
        const behind = d - course.span;
        const tail = path.at(behind < 0 ? behind + path.length : behind);
        const forward = V.normalize(V.subtract(frame.position, tail.position));
        const up = { ...zero, y: 1 };
        frame.rotation = Rotation.aimPlane({ ...zero, z: 1 }, up, forward, Q.rotateVector(frame.rotation, up), 0);
      }
      return course.mount ? Rigid.prepareCompose(frame)(course.mount) : frame;
    }
    return structuredClone(course?.type === "placement" ? course.placement : entry);
  }
  function values(t: number): Record<string, number> {
    const travels: Record<string, number> = Object.create(null);
    for (const row of channels) {
      const { link, roll } = row;
      travels[link] = roll ? (t <= roll.start ? 0 : (travels[roll.along]! - roll.initial) * roll.scale)
        : channelValue(row, t) * (signs.get(link) ?? 1);
      if (!Number.isFinite(travels[link])) throw new RangeError("Unrepresentable joint travel for " + link);
    }
    return travels;
  }
  // These channels are monotone between consecutive endpoints. Include
  // every endpoint before allowing a reader to expose a joint coordinate.
  if (rig) {
    const limits = new Set([start, ...channels.flatMap((channel) =>
      channel.moves.flatMap((move) => [move.start, move.end]))]);
    if (Number.isFinite(end)) limits.add(end);
    for (const { roll } of channels) if (roll) limits.add(roll.start);
    if (wheels) for (const leg of clock.route!.legs) limits.add(leg.start);
    if (stride) for (const foot of clock.stride!.strides[0]!.footfalls) {
      const period: number = clock.stride!.period;
      limits.add(start + period * foot.touchdown);
      limits.add(start + period * (foot.touchdown + foot.duty));
      limits.add(start + period * (foot.touchdown + (1 + foot.duty) / 2));
    }
    try {
      for (const t of limits) if (!rig.admits(pose(t))) return null;
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }
  function pose(time: number): Pose {
    const t: number = limit(time);
    if (stride) return stride(t);
    const travels = values(t);
    if (wheels) return wheels.pose(t, travels);
    return { root: root(time), links: {}, travels: { ...travels } };
  }
  return {
    start, end, pose, root, entity: entity ? structuredClone(entity) : undefined,
    cycles: wheels?.cycles ?? (clock.stride ? [publishFootfalls(clock.stride).cycle] : []),
    instants: instants.map((row) => ({ ...row })),
    frame: (type, id, time) => rig ? rig.frame(pose(time), type, id) : null,
    rate(time) {
      if (course?.type === "path" || clock.route) return null;
      const velocity = course?.type === "translation" && time >= start && time <= end ? course.velocity : zero;
      return { transform: root(time), velocity: { ...velocity }, angularVelocity: { ...zero }, acceleration: { ...zero } };
    },
  };
}
