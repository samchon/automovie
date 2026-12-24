import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryPhysicsGjkTypes as Gjk,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShape,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieEnvironmentCollisionShape as Shape,
} from "@automovie/interface";

import type { IBodyGeometry } from "../performance/IBodyGeometry";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { readPhysicalShape } from "../performance/readPhysicalShape";
import { rigsOf, type IRig } from "../performance/retainedRigs";
import { shapeId } from "../performance/shapeId";
import type { IClearanceBody } from "./IClearanceBody";
import type { IClearanceEnvelope } from "./IClearanceEnvelope";

/** Select complete carriers, including the toe segments of each requested sole. */
export function prepareClearanceBody(
  reader: Reader,
  id: string,
  interval: IAutoMovieMotionInterval,
  regions?: readonly AutoMovieHumanoidRegion[],
  whole: boolean = false,
): IClearanceBody | null {
  const envelope: IClearanceEnvelope | null = MotionEnvelope.of(reader);
  const bound: Reader.IBound | null = envelope?.bound(id, interval) ?? null;
  const rig: IRig | undefined = rigsOf(reader)?.get(id);
  const selected: Set<Bone> = new Set();
  const required: Map<string, IAutoMoviePhysicalShape> = new Map();
  const feet: Map<Bone, number> = new Map();
  if (regions) {
    const body: IBodyGeometry | undefined = rig?.geometry ?? rig?.segments;
    if (!rig || !body || !regions.length) return null;
    for (const region of regions) {
      // Clearance needs the whole carrier. A ray exit or a measured
      // plantar point is unnecessary for the socket's enclosing solids.
      const bone: Bone | undefined = region === "seat"
        ? "hips"
        : region === "soleLeft" || region === "heelLeft"
          ? "leftFoot"
          : region === "soleRight" || region === "heelRight"
            ? "rightFoot"
            : Kinematics.HUMANOID_SURFACE_REGION_TABLE[region]?.station.bone;
      if (!bone) return null;
      selected.add(bone);
      if (region === "soleLeft" || region === "soleRight") {
        const toes: Bone = region === "soleLeft" ? "leftToes" : "rightToes";
        if (rig.parents.has(toes)) selected.add(toes);
      }
    }
    const carriers: Map<string, Bone> = new Map();
    for (const bone of rig.parents.keys()) carriers.set(bone, bone);
    for (const segment of body.segments) {
      const bone: Bone | undefined = carriers.get(segment.bone);
      if (!bone) return null;
      if (!whole && !selected.has(bone)) continue;
      if (!segment.shapes.length) return null;
      for (const shape of segment.shapes) {
        const key: string = shapeId(id, bone, shape.id);
        if (required.has(key)) return null;
        required.set(key, shape);
      }
      if (
        !bound &&
        !whole &&
        (bone === "leftFoot" ||
        bone === "leftToes" ||
        bone === "rightFoot" ||
        bone === "rightToes")
      ) {
        // hpp-core bc815168 solid-solid-collision.cc:215-247. The speed
        // bound needs the farthest material point about the bone origin.
        // A core vertex has norm at most sqrt(3) times its largest component.
        // Four times the largest component or radius encloses the widened
        // core and scales exactly in binary64 unless it overflows.
        let reach: number = 0;
        for (const shape of segment.shapes) {
          const core: Gjk.ISolid = Geometry.modelSolidCore(shape);
          reach = Math.max(reach, core.radius);
          for (const point of core.points)
            reach =
              Math.max(reach, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
        }
        if (!(reach > 0 && Number.isFinite(4 * reach))) return null;
        feet.set(bone, 4 * reach);
      }
    }
    for (const bone of selected)
      if (!body.segments.some((s) => s.bone === bone && s.shapes.length))
        return null;
  }

  const times: number[] = bound?.boundaries.map((entry) => entry.filmSecond) ??
    [];
  for (const piece of bound?.pieces ??
    [])
    times.push(piece.interval.start, piece.interval.end);
  const shapes: Map<string, Shape> = new Map();
  return {
    id, times,
    speed(start, end) {
      if (!envelope || !shapes.size) return null;
      let maximum: number = 0;
      if (bound) {
        for (const key of shapes.keys()) {
          const piece: Reader.IPiece | undefined = bound.pieces.find((p) =>
            p.body === id && p.shape === key && p.interval.start <= start && end <= p.interval.end);
          if (
            !piece || piece.maximumSpeed === null || !(piece.maximumSpeed >= 0)
          )
            return null;
          maximum = Math.max(maximum, piece.maximumSpeed);
        }
      } else {
        if (
          !envelope.footSpeed || !regions || whole || !selected.size || feet.size !== selected.size
        )
          return null;
        for (const [bone, radius] of feet) {
          const speed: number | null = envelope.footSpeed(id, bone, radius, start, end);
          if (speed === null || !(speed >= 0)) return null;
          maximum = Math.max(maximum, speed);
        }
      }
      return maximum;
    },
    read(instant, sample) {
      if (!sample.performers.some((p) => p.id === id)) return null;
      const rows: Shape[] = sample.shapes.filter((s) => s.entryId === id);
      const ids: Set<string> = new Set(rows.map((s) => s.id));
      const knot: Reader.IBoundary | undefined = bound?.boundaries.find((b) => b.filmSecond === instant.filmSecond);
      const expected: readonly string[] | null | undefined = knot?.[instant.side ?? "at"];
      if (ids.size !== rows.length || expected === null ||
          (expected && (expected.length !== ids.size || expected.some((key) => !ids.has(key))))) return null;
      const first: boolean = shapes.size === 0;
      const solids: Gjk.ISolid[] = [];
      for (const shape of rows) {
        if (regions && !whole && !required.has(shape.id)) continue;
        const original: IAutoMoviePhysicalShape | undefined = required.get(shape.id);
        const prev: Shape | undefined = shapes.get(shape.id);
        if (regions && (!original || shape.partId === null || shape.id !== shapeId(id, shape.partId, original.id) ||
            !sameGeometry(original, shape.geometry))) return null;
        if (
          !regions && !first && (!prev || prev.partId !== shape.partId || !sameGeometry(prev.geometry, shape.geometry))
        )
          return null;
        const physical: IAutoMoviePhysicalShape | null = readPhysicalShape(shape);
        if (!physical) return null;
        solids.push(Geometry.modelSolidCore(physical, Transform.of(shape.frame.position, shape.frame.rotation)));
      }
      if (!solids.length || (regions && solids.length !== required.size) ||
          (!first && solids.length !== shapes.size)) return null;
      if (first)
        for (const row of rows)
        if (!regions || required.has(row.id)) shapes.set(row.id, row);
      return solids;
    },
  };

  function sameGeometry(a: Shape["geometry"], b: Shape["geometry"]): boolean {
    switch (a.kind) {
      case "ground":
        return false;
      case "sphere":
        return b.kind === "sphere" && a.radius === b.radius;
      case "capsule":
        return b.kind === "capsule" &&
        a.radius === b.radius &&
        a.halfLength === b.halfLength;
      case "box":
        return b.kind === "box" &&
        V.equals(a.halfExtents, b.halfExtents);
      case "hull":
        return b.kind === "hull" && a.points.length === b.points.length &&
        a.points.every((point, i) => V.equals(point, b.points[i]!));
    }
  }
}
