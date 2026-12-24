import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { comparisonFrames } from "./comparisonFrames";
import { samplePeak } from "./samplePeak";

type Observation = Frame | { point: Vector; normal?: Vector };

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };

export const compareFrames: Motion["audit"]["compareFrames"] = (
  reader,
  { first, second, firstAt, at, measure, extremum },
) => {
  const prepared = comparisonFrames(reader, "motion.compareFrames", [
    ["first", first],
    ["second", second],
  ]);
  if (!prepared.success) return prepared;
  const { frame } = prepared.value;
  function normal(row: Observation): Vector | undefined {
    return "point" in row ? row.normal : Q.rotateVector(row.rotation, UP);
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
      return (q.x - p.x) * (axis.x / size) + (q.y - p.y) * (axis.y / size) + (q.z - p.z) * (axis.z / size);
    }
    if (measure === "elevation") {
      const up = normal(b);
      if (!("rotation" in a) || !up || !(V.length(up) > 0)) return null;
      const axis = Q.rotateVector(a.rotation, FORWARD);
      return Math.atan2(V.dot(axis, up), V.length(V.cross(axis, up))) / Q.DEG2RAD;
    }
    if (measure === "drift") {
      if (!("rotation" in b)) return null;
      const relative = Q.rotateVector(Q.inverse(b.rotation), V.subtract(p, b.position));
      origin ??= relative;
      return V.distance(relative, origin);
    }
    if (measure === "aim") {
      if (!("rotation" in a)) return null;
      const toward = V.subtract(q, p);
      if (!(V.length(toward) > 0)) return null;
      return V.angleBetween(Q.rotateVector(a.rotation, FORWARD), toward) / Q.DEG2RAD;
    }
    const u = normal(a);
    const v = normal(b);
    if (!u || !v || !(V.length(u) > 0 && V.length(v) > 0)) return null;
    return V.angleBetween(u, measure === "opposition" ? V.scale(v, -1) : v) / Q.DEG2RAD;
  }, extremum);
};
