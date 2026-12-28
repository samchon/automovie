import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add, scale } from "../vectors/vector3";
import { aggregatePartMass } from "./aggregatePartMass";
import { placePartMass } from "./placePartMass";

/**
 * Publish the mass products of a retained geometry result without rebuilding its parts.
 *
 * With `demand = "body"`, computes only total mass and center of mass for `scene.body`,
 * skipping principal-axis rotations, inverse link frames and 3x3 inertia tensors while
 * keeping `deferredMass` for a later full finish. With `demand = "model"`, skips per-link
 * inertia summaries when only model-level moments and properties are read.
 */
export function finishPartMass(
  compiled: IAutoMovieGeometryPartCompiled,
  demand: "full" | "body" | "model" = "full",
): IAutoMovieGeometryPartCompiled {
  if (!compiled.deferredMass) return compiled;
  const { deferredMass, ...rest } = compiled;
  const { model, scene } = compiled;
  const { restitution, drag, contact } = model;
  if (demand === "body") {
    if (scene.body) return compiled;
    const ordered: readonly IAutoMovieGeometryPartCompiled.IMassItem[] =
      [...deferredMass].sort((a, b) => compareCodeUnits(a.partId, b.partId));
    const points: Map<string, (point: IAutoMovieVector3) => IAutoMovieVector3> = new Map();
    let mass: number = 0;
    let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let singleCenter: IAutoMovieVector3 | null = null;
    for (const item of ordered) {
      let point = points.get(item.link);
      if (!point) {
        const frame: IAutoMovieTransform = compiled.linkFrames[item.link] ?? identity();
        point = preparePoint({ position: frame.translation, rotation: frame.rotation });
        points.set(item.link, point);
      }
      const center: IAutoMovieVector3 = point(item.localCom);
      if (ordered.length === 1) singleCenter = center;
      mass += item.mass;
      first = add(first, scale(center, item.mass));
    }
    const centerOfMass: IAutoMovieVector3 =
      ordered.length === 1 ? { ...singleCenter! } : scale(first, 1 / mass);
    return {
      ...compiled,
      model: {
        ...model,
        dimensions: { ...model.dimensions, mass },
        provenance: {
          ...model.provenance,
          units: { ...model.provenance.units, mass: "kg" },
        },
      },
      scene: {
        ...scene,
        body: {
          mass,
          centerOfMass,
          ...(restitution !== null && { restitution }),
          ...(drag && { drag }),
          ...(contact && { contact }),
        },
      },
    };
  }
  const frames: Map<string, IAutoMovieTransform> = new Map(Object.entries(compiled.linkFrames));
  const local: Map<string, IAutoMovieGeometryPartCompiled.IMassItem> = new Map(
    deferredMass.map((item) => [item.partId, item]),
  );
  const issues: ModelIssues = new ModelIssues();
  const { masses, moments, properties, linkProperties } = aggregatePartMass(
    placePartMass(deferredMass, frames),
    frames,
    issues,
    { includeLinks: demand === "full", local },
  );
  if (!properties || issues.errors.length)
    throw new Error("Deferred mass must have passed the assembly range and uniqueness checks");
  return {
    ...rest, masses, moments, linkProperties,
    model: {
      ...model, masses, properties,
      dimensions: { ...model.dimensions, mass: properties.mass },
      provenance: {
        ...model.provenance,
        units: { ...model.provenance.units, mass: "kg" },
      },
    },
    scene: {
      ...scene,
      body: {
        mass: properties.mass,
        centerOfMass: properties.centerOfMass,
        ...(restitution !== null && { restitution }),
        ...(drag && { drag }),
        ...(contact && { contact }),
      },
    },
  };
}
