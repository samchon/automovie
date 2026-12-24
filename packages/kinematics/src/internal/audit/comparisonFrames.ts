import {
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { humanSignature } from "./humanSignature";

export function comparisonFrames(
  reader: Reader,
  producer: string,
  refs: readonly (readonly [string | number, Motion.ComparisonFrame])[],
) {
  const bearings = new Map<Motion.IBearing, Observation>();
  for (const [key, ref] of refs) {
    if (ref.type !== "bearing" || bearings.has(ref)) continue;
    const x = ref.to.x - ref.from.x;
    const z = ref.to.z - ref.from.z;
    const length = Math.hypot(x, z);
    if (
      !(length > 0 &&
      Number.isFinite(length) &&
      Number.isFinite(ref.from.y) &&
      Number.isFinite(ref.to.y))
    )
      return motionFailure(producer, "parameter", null,
        "a finite, nonzero horizontal direction", "The points do not define a horizontal bearing.", [key]);
    bearings.set(ref, {
      point: ref.from,
      normal: ref.direction === "along"
        ? { x: x / length, y: 0, z: z / length }
        : { x: z / length, y: 0, z: -x / length },
    });
  }
  const rigs = rigsOf(reader);
  const poses = new WeakMap<Reader.ISubject, ReturnType<typeof humanSignature>>();
  function signature(row: Reader.ISubject) {
    let value = poses.get(row);
    if (!value) {
      value = humanSignature(row, rigs?.get(row.id));
      poses.set(row, value);
    }
    return value;
  }
  function findPerformer(
    performers: readonly Reader.ISubject[],
    id: string,
  ): Reader.ISubject | undefined {
    for (let i = 0; i < performers.length; ++i) {
      const row = performers[i]!;
      if (row.id === id) return row;
    }
    return undefined;
  }
  function frame(
    ref: Motion.ComparisonFrame,
    sample: Reader.ISample,
    instant: Reader.IInstant,
  ): Observation | null {
    if (ref.type === "bearing") return bearings.get(ref) ?? null;
    if (ref.type === "world") return ref.transform;
    if (ref.type === "point") return ref;
    if (ref.type === "root") {
      const owner = findPerformer(sample.performers, ref.entity);
      return owner
        ? owner.root
        : sampleProp(reader, sample, instant, ref.entity);
    }
    const owner = findPerformer(sample.performers, ref.performer);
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
        ? {
            point: a,
            normal: {
              x: delta.x / length,
              y: delta.y / length,
              z: delta.z / length,
            },
          }
        : null;
    }
    const frames = owner.frames;
    const pathLen = ref.path.length;
    let match: Reader.IFrame | undefined;
    let matchCount = 0;
    for (let i = 0; i < frames.length; ++i) {
      const f = frames[i]!;
      if (
        f.type !== ref.type ||
        f.performer !== ref.performer ||
        f.path.length !== pathLen ||
        f.feature !== ref.feature
      )
        continue;
      let samePath = true;
      for (let j = 0; j < pathLen; ++j) {
        if (f.path[j] !== ref.path[j]) {
          samePath = false;
          break;
        }
      }
      if (!samePath) continue;
      match = f;
      if (++matchCount > 1) break;
    }
    if (matchCount === 1 && match) {
      const { translation, rotation } = match.world;
      return { position: translation, rotation };
    }
    if (
      matchCount ||
      pathLen !== 1 ||
      (ref.type !== "site" &&
      ref.type !== "joint")
    )
      return null;
    const pose = signature(owner);
    return (ref.type === "site" ? pose.site(ref.path[0]) : pose.joints.get(ref.path[0])) ??
      null;
  }
  function point(
    ref: Motion.ComparisonFrame,
    sample: Reader.ISample,
    instant: Reader.IInstant,
  ): Vector | null {
    const value = frame(ref, sample, instant);
    return value && ("point" in value ? value.point : value.position);
  }
  return { success: true, value: { frame, point } } as const;
}

type Observation = Frame | { point: Vector; normal?: Vector };
