import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import {
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { groundHeightRange } from "../graded-ground/groundHeightRange";
import { prepareGroundAxes } from "../graded-ground/prepareGroundAxes";
import { materialRecord } from "../physical-material/materialRecord";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { worldDeckPatch } from "./worldDeckPatch";

/** A ground patch as a fixed collider with the record of its material. */
export function groundShape(
  patch: IEnvironmentState.IPatch, digest: (
    value: unknown,
  ) => string,
  ranges?: Map<IAutoMovieHeightRule.IGraded, readonly [number, number]>,
): IAutoMovieEnvironmentCollisionShape {
  const { support, rule, onward, depth, layerFrame } = worldDeckPatch(patch);
  if (layerFrame) throw new RangeError("A vertical deck has no world height graph");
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
    const known = ranges?.get(rule);
    if (known) {
      include(known[0]);
      include(known[1]);
    } else {
      const { extent, relief: base } = rule;
      const { world } = prepareGroundAxes(extent, extent.along);
      let low = Infinity;
      let high = -Infinity;
      // Each gradient dot product stays within the unit cell diagonal.
      // Convex interpolation and normalized octave weights preserve that bound.
      if (base.kind === "noise") {
        low = base.mean - Math.SQRT2 * base.amplitude;
        high = base.mean + Math.SQRT2 * base.amplitude;
      } else {
        const corners = ranges ? [world(0, 0), world(extent.width, 0),
          world(extent.width, extent.depth), world(0, extent.depth)] : support.boundary;
        const range = groundHeightRange(base, corners);
        low = range.min;
        high = range.max;
      }
      for (const line of rule.borderBlends ?? []) for (const height of line.heights) {
        low = Math.min(low, height);
        high = Math.max(high, height);
      }
      for (const bed of rule.beds) {
        const range = groundHeightRange(bed.height, bed.polygon);
        low = Math.min(low, range.min);
        high = Math.max(high, range.max);
      }
      ranges?.set(rule, [low, high]);
      include(low);
      include(high);
    }
  }
  if (depth && bounds.min.y > -Infinity)
    bounds.min.y = roundMotionKeyFraction(subtractMotionKeyFractions(toMotionKeyFraction(bounds.min.y), toMotionKeyFraction(depth)), -1);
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
