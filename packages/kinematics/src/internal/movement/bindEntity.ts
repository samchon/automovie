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
import { prepareEntityRig } from "./prepareEntityRig";
import { sampleMove } from "./sampleMove";

const zero = { x: 0, y: 0, z: 0 };
const origin = { position: zero, rotation: { ...zero, w: 1 } };

export function bindEntity(
  clock: IEntityClock,
  model: IAutoMovieEntity | null,
  entry: Frame = origin,
): Moved.IBody | null {
  const { start, end, channels, source, instants } = clock;
  const { course } = source;
  const entity = model ? structuredClone(model) : undefined;
  const rig = entity ? prepareEntityRig(entity, new Set(channels.map((row) => row.link))) : null;
  if ((entity || channels.length) && !rig) return null;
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
    for (const { link, initial, moves } of channels) {
      let low = 0;
      let high = moves.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (moves[mid]!.start <= t) low = mid + 1;
        else high = mid;
      }
      travels[link] = low ? sampleMove(moves[low - 1]!, t).value : initial;
    }
    return travels;
  }
  // These channels are monotone between consecutive endpoints. Include
  // every endpoint before allowing a reader to expose a joint coordinate.
  if (rig) {
    const limits = new Set([start, ...channels.flatMap((channel) =>
      channel.moves.flatMap((move) => [move.start, move.end]))]);
    if (Number.isFinite(end)) limits.add(end);
    for (const t of limits) if (!rig.admits(pose(t))) return null;
  }
  function pose(time: number): Pose {
    const travels = values(limit(time));
    return { root: root(time), links: {}, travels: { ...travels } };
  }
  return {
    start, end, pose, root, entity: entity ? structuredClone(entity) : undefined, cycles: [],
    instants: instants.map((row) => ({ ...row })),
    frame: (type, id, time) => rig ? rig.frame(pose(time), type, id) : null,
    rate(time) {
      if (course?.type === "path") return null;
      const velocity = course?.type === "translation" && time >= start && time <= end ? course.velocity : zero;
      return { transform: root(time), velocity: { ...velocity }, angularVelocity: { ...zero }, acceleration: { ...zero } };
    },
  };
}
