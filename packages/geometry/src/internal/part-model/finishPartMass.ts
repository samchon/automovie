import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion/multiply";
import type { IPartMassContribution } from "./IPartMassContribution";
import { aggregatePartMass } from "./aggregatePartMass";

type Item = IAutoMovieGeometryPartCompiled.IMassItem;

/**
 * Only defer sums that cannot report an overflow, invalid weight or duplicate.
 * For at most 2^32 rows, masses in [2^-40,2^40], component magnitudes below
 * 2^40 and unit rotations, even the bound obtained by dividing the entire
 * first moment by the smallest mass is below 2^170 after both transforms.
 * Squaring this and summing the weighted shifts stays below 2^420.
 * Anything outside the sufficient bounds gets the usual full validation.
 */
export function deferredPartIds(
  items: readonly Item[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
): ReadonlySet<string> | undefined {
  const ids = new Set<string>();
  const bound = 2 ** 40;
  for (const item of items) {
    if (ids.has(item.partId) || item.partId === "__proto__" ||
        item.mass < 1 / bound || item.mass > bound ||
        !small(item.localCom) || !small(item.inertia) || !rotation(item.localInertiaRotation))
      return undefined;
    ids.add(item.partId);
  }
  for (const frame of frames.values())
    if (!small(frame.translation) || !rotation(frame.rotation)) return undefined;
  return ids;

  function small({ x, y, z }: IAutoMovieVector3): boolean {
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= bound;
  }
  function rotation({ x, y, z, w }: IAutoMovieTransform["rotation"]): boolean {
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) <= 2;
  }
}

/** Place contributions in the same order and frames for direct and delayed compilation. */
export function placePartMass(
  items: readonly Item[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
): IPartMassContribution[] {
  const points = new Map<string, ReturnType<typeof preparePoint>>();
  return items.map((item) => {
    const frame = frames.get(item.link) ?? identity();
    let point = points.get(item.link);
    if (!point) {
      point = preparePoint({ position: frame.translation, rotation: frame.rotation });
      points.set(item.link, point);
    }
    return {
      partId: item.partId,
      link: item.link,
      mass: item.mass,
      centerOfMass: point(item.localCom),
      inertia: item.inertia,
      inertiaRotation: multiply(frame.rotation, item.localInertiaRotation),
      path: item.path,
    };
  });
}

/** Publish the mass products of a retained geometry result without rebuilding its parts. */
export function finishPartMass(
  compiled: IAutoMovieGeometryPartCompiled,
): IAutoMovieGeometryPartCompiled {
  if (!compiled.deferredMass) return compiled;
  const { deferredMass, ...rest } = compiled;
  const frames = new Map(Object.entries(compiled.linkFrames));
  const issues = new ModelIssues();
  const { masses, moments, properties, linkProperties } = aggregatePartMass(
    placePartMass(deferredMass, frames), frames, issues,
  );
  if (!properties || issues.errors.length)
    throw new Error("Deferred mass must have passed the assembly range and uniqueness checks");
  const { model, scene } = compiled;
  const { restitution, drag, contact } = model;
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
