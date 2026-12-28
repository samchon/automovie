import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { shapedRelief } from "../graded-ground/shapedRelief";
import { materialRecord } from "../physical-material/materialRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";

/** A ground patch as a fixed collider with the record of its material. */
export function groundShape(
  { support, rule, onward, depth }: IEnvironmentState.IPatch, digest: (
    value: unknown,
  ) => string,
): IAutoMovieEnvironmentCollisionShape {
  const { surfaceId, spaceId, entryId, material } = support;
  const bounds: IAutoMovieWorldBounds = {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (const p of support.boundary)
    for (const axis of ["x", "y", "z"] as const) {
      bounds.min[axis] = Math.min(bounds.min[axis], p[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], p[axis]);
    }
  if (rule.kind === "heightfield") for (const y of rule.samples) include(y);
  if (rule.kind === "graded") {
    const base: IAutoMovieHeightRule.IGraded["relief"] = rule.relief;
    // Each gradient dot product stays within the unit cell diagonal.
    // Convex interpolation and normalized octave weights preserve that bound.
    if (base.kind === "noise") {
      include(base.mean - Math.SQRT2 * base.amplitude);
      include(base.mean + Math.SQRT2 * base.amplitude);
    } else if (base.kind === "shaped") {
      const range = shapedRelief.heightRange(base, support.boundary);
      include(range.min);
      include(range.max);
    } else for (const p of support.boundary)
      include(base.originHeight + p.x * base.slopeX + p.z * base.slopeZ);
    for (const bed of rule.beds)
      for (const p of bed.polygon)
        include(bed.height.originHeight + p.x * bed.height.slopeX + p.z * bed.height.slopeZ);
  }
  bounds.min.y -= depth ?? 0;
  const plan = ({ x, z }: IAutoMovieVector3) => ({ x, z });
  const form = {
    rule,
    boundary: support.boundary.map(plan),
    holes: support.holes.map((ring) => ring.map(plan)),
    ...(depth === undefined ? {} : { depth }),
    ...(onward ? { onward } : {}),
  };
  return {
    id: JSON.stringify([entryId, spaceId, surfaceId, "ground"]),
    entryId,
    partId: null,
    frame: environmentFrame(),
    bounds,
    material: material === null ? null : materialRecord(material),
    anchored: true,
    geometry: {
      kind: "ground",
      spaceId,
      surfaceId,
      ...form,
      key: digest(form),
    },
  };

  function include(y: number): void {
    bounds.min.y = Math.min(bounds.min.y, y);
    bounds.max.y = Math.max(bounds.max.y, y);
  }
}
