import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { humanSignature } from "./humanSignature";
import { samplePeak } from "./samplePeak";

type Observation = Frame | { point: Vector; normal?: Vector };

export const compareFrames: Motion["compareFrames"] = (reader, { first, second, firstAt, at, measure, extremum }) => {
  const bearings = new Map<Motion.IBearing, Observation>();
  for (const [key, ref] of [["first", first], ["second", second]] as const) {
    if (ref.type !== "bearing" || bearings.has(ref)) continue;
    const x = ref.to.x - ref.from.x;
    const z = ref.to.z - ref.from.z;
    const length = Math.hypot(x, z);
    if (!(length > 0 && Number.isFinite(length) && Number.isFinite(ref.from.y) && Number.isFinite(ref.to.y)))
      return motionFailure("motion.compareFrames", "parameter", null,
        "a finite, nonzero horizontal direction", "The points do not define a horizontal bearing.", [key]);
    bearings.set(ref, { point: ref.from, normal: ref.direction === "along"
      ? { x: x / length, y: 0, z: z / length }
      : { x: z / length, y: 0, z: -x / length } });
  }
  const poses = new WeakMap<Reader.ISubject, ReturnType<typeof humanSignature>>();
  function signature(row: Reader.ISubject) {
    let value = poses.get(row);
    if (!value) {
      value = humanSignature(row, rigsOf(reader)?.get(row.id));
      poses.set(row, value);
    }
    return value;
  }
  function frame(ref: Motion.ComparisonFrame, sample: Reader.ISample, instant: Reader.IInstant): Observation | null {
    if (ref.type === "bearing") return bearings.get(ref) ?? null;
    if (ref.type === "world") return ref.transform;
    if (ref.type === "point") return ref;
    if (ref.type === "root") {
      const owner = sample.performers.find((row) => row.id === ref.entity);
      return owner ? owner.root : sampleProp(reader, sample, instant, ref.entity);
    }
    const owner = sample.performers.find((row) => row.id === ref.performer);
    if (!owner) return ref.type === "site" && ref.path.length === 1
      ? sampleProp(reader, sample, instant, ref.performer, ref.path[0]) : null;
    if (ref.type === "centerOfMass") {
      const point = signature(owner).centre();
      return point ? { point } : null;
    }
    if (ref.type === "midpoint" || ref.type === "segment") {
      const pose = signature(owner);
      const a = pose.point(ref.bones[0]);
      const b = pose.point(ref.bones[1]);
      if (!a || !b) return null;
      if (ref.type === "midpoint") return { point: V.scale(V.add(a, b), 0.5) };
      const delta = V.subtract(b, a);
      const length = V.length(delta);
      return length > 0 && Number.isFinite(length)
        ? { point: a, normal: { x: delta.x / length, y: delta.y / length, z: delta.z / length } } : null;
    }
    const matches = owner.frames.filter((f) => f.type === ref.type && f.performer === ref.performer &&
      f.path.length === ref.path.length && f.path.every((part, i) => part === ref.path[i]) && f.feature === ref.feature);
    if (matches.length === 1) {
      const { translation, rotation } = matches[0]!.world;
      return { position: translation, rotation };
    }
    if (matches.length || ref.path.length !== 1 || (ref.type !== "site" && ref.type !== "joint")) return null;
    const pose = signature(owner);
    return (ref.type === "site" ? pose.site(ref.path[0]) : pose.joints.get(ref.path[0])) ?? null;
  }
  function normal(row: Observation): Vector | undefined {
    return "point" in row ? row.normal : Q.rotateVector(row.rotation, { x: 0, y: 1, z: 0 });
  }
  let pinned: Observation | null = null;
  if (firstAt) {
    const start = reader.read(firstAt);
    if (!start.success) return start;
    pinned = frame(first, start.value, firstAt);
    if (!pinned) return motionFailure("motion.compareFrames", "reference", firstAt.filmSecond,
      "a retained first operand", "The pinned frame is missing or ambiguous.", ["firstAt"]);
  }
  let origin: Vector | undefined;
  return samplePeak("motion.compareFrames", reader, at, (sample, instant) => {
    const a = pinned ?? frame(first, sample, instant);
    const b = frame(second, sample, instant);
    if (!a || !b) return null;
    const p = "point" in a ? a.point : a.position;
    const q = "point" in b ? b.point : b.position;
    if (measure === "distance") return V.distance(p, q);
    if (measure === "horizontal") return V.horizontalDistance(p, q);
    if (measure === "rise") return q.y - p.y;
    if (measure === "depth") return q.z - p.z;
    if (measure === "projection") {
      const axis = normal(a);
      if (!axis) return null;
      const size = Math.hypot(axis.x, axis.y, axis.z);
      if (!(size > 0 && Number.isFinite(size))) return null;
      return V.dot(V.subtract(q, p), { x: axis.x / size, y: axis.y / size, z: axis.z / size });
    }
    if (measure === "elevation") {
      const up = normal(b);
      if (!("rotation" in a) || !up || !(V.length(up) > 0)) return null;
      const axis = Q.rotateVector(a.rotation, { x: 0, y: 0, z: 1 });
      return Math.atan2(V.dot(axis, up), V.length(V.cross(axis, up))) / Q.DEG2RAD;
    }
    if (measure === "drift") {
      if (!("rotation" in b)) return null;
      const relative = Rigid.prepareLocalPoint(b)(p);
      origin ??= relative;
      return V.distance(relative, origin);
    }
    if (measure === "aim") {
      if (!("rotation" in a)) return null;
      const toward = V.subtract(q, p);
      if (!(V.length(toward) > 0)) return null;
      return V.angleBetween(Q.rotateVector(a.rotation, { x: 0, y: 0, z: 1 }), toward) / Q.DEG2RAD;
    }
    const u = normal(a);
    const v = normal(b);
    if (!u || !v || !(V.length(u) > 0 && V.length(v) > 0)) return null;
    return V.angleBetween(u, measure === "opposition" ? V.scale(v, -1) : v) / Q.DEG2RAD;
  }, extremum);
};
