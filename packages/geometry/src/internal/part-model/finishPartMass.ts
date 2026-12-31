import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add, scale } from "../vectors/vector3";
import { aggregatePartMass } from "./aggregatePartMass";
import { placePartMass } from "./placePartMass";
import { summarizePartMassRows } from "./summarizePartMassRows";

/**
 * Publish the mass products of a retained geometry result without rebuilding its parts.
 *
 * With `demand = "body"`, computes only total mass and center of mass for `scene.body`,
 * skipping principal-axis rotations, inverse link frames and 3x3 inertia tensors while
 * keeping `deferredMass` for later upgrades. With `demand = "model"`, computes model-level
 * masses, moments and properties while keeping `deferredMass` so a later `"full"` finish
 * can complete per-link inertia summaries without repeating world placement.
 */
export function finishPartMass(
  compiled: IAutoMovieGeometryPartCompiled,
  demand: "full" | "body" | "model" = "full",
): IAutoMovieGeometryPartCompiled {
  const { deferredMass } = compiled;
  if (!deferredMass) return compiled;
  if (demand === "body") {
    if (compiled.scene.body) return compiled;
    const { model, scene } = compiled;
    const { restitution, drag, contact } = model;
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
        dimensions: { mass, ...model.dimensions },
        provenance: {
          ...model.provenance,
          units: { mass: "kg", ...model.provenance.units },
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
  if (demand === "model") {
    if (compiled.model.properties !== null) return compiled;
    const { model, scene } = compiled;
    const { restitution, drag, contact } = model;
    const frames: Map<string, IAutoMovieTransform> = new Map(Object.entries(compiled.linkFrames));
    const issues: ModelIssues = new ModelIssues();
    const { masses, moments, properties, linkProperties } = aggregatePartMass(
      placePartMass(deferredMass, frames),
      frames,
      issues,
      { includeLinks: false },
    );
    if (!properties || issues.errors.length)
      throw new Error("Deferred mass must have passed the assembly range and uniqueness checks");
    // Retain `deferredMass` so a subsequent `"full"` call can complete `linkProperties`.
    const finishedForms = finishFormMasses(compiled.forms, masses);
    return {
      ...compiled,
      ...(finishedForms !== undefined ? { forms: finishedForms } : {}),
      masses,
      moments,
      linkProperties,
      model: {
        ...model,
        masses,
        properties,
        dimensions: { mass: properties.mass, ...model.dimensions },
        provenance: {
          ...model.provenance,
          units: { mass: "kg", ...model.provenance.units },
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
  const { deferredMass: _omit, ...rest } = compiled;
  // Upgrading from `"model"` to `"full"`: compute only per-link summaries directly from local mass items.
  if (compiled.model.properties !== null) {
    const issues: ModelIssues = new ModelIssues();
    const ordered: readonly IAutoMovieGeometryPartCompiled.IMassItem[] =
      [...deferredMass].sort((a, b) => compareCodeUnits(a.partId, b.partId));
    const byLink: Map<string, IAutoMovieCombinePhysicalMassProperties.IPart[]> = new Map();
    for (const item of ordered) {
      if (!Object.hasOwn(compiled.linkFrames, item.link)) continue;
      const localRow: IAutoMovieCombinePhysicalMassProperties.IPart = {
        mass: item.mass,
        centerOfMass: item.localCom,
        inertia: item.inertia,
        inertiaRotation: item.localInertiaRotation,
      };
      const list = byLink.get(item.link);
      if (list) list.push(localRow);
      else byLink.set(item.link, [localRow]);
    }
    const linkProperties: Record<string, IAutoMovieCompiledModel.IMassProperties> = {};
    for (const [link, rows] of byLink) {
      const summary = summarizePartMassRows(rows, ["physics", link], issues);
      if (summary !== null) linkProperties[link] = summary;
    }
    if (issues.errors.length)
      throw new Error("Deferred mass must have passed the assembly range and uniqueness checks");
    return { ...rest, linkProperties };
  }
  const { model, scene } = compiled;
  const { restitution, drag, contact } = model;
  const frames: Map<string, IAutoMovieTransform> = new Map(Object.entries(compiled.linkFrames));
  const local: Map<string, IAutoMovieGeometryPartCompiled.IMassItem> = new Map(
    deferredMass.map((item) => [item.partId, item]),
  );
  const issues: ModelIssues = new ModelIssues();
  const { masses, moments, properties, linkProperties } = aggregatePartMass(
    placePartMass(deferredMass, frames),
    frames,
    issues,
    { includeLinks: true, local },
  );
  if (!properties || issues.errors.length)
    throw new Error("Deferred mass must have passed the assembly range and uniqueness checks");
  const finishedForms = finishFormMasses(rest.forms, masses);
  return {
    ...rest,
    ...(finishedForms !== undefined ? { forms: finishedForms } : {}),
    masses,
    moments,
    linkProperties,
    model: {
      ...model,
      masses,
      properties,
      dimensions: { mass: properties.mass, ...model.dimensions },
      provenance: {
        ...model.provenance,
        units: { mass: "kg", ...model.provenance.units },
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

function finishFormMasses(
  forms: IAutoMovieGeometryPartCompiled["forms"],
  masses: Readonly<Record<string, number>>,
): IAutoMovieGeometryPartCompiled["forms"] {
  if (!forms?.length) return forms;
  return forms.map((entry): IAutoMovieGeometryPartCompiled.IForm => {
    const ids = entry.form.replace;
    if (ids.length === 0 || !ids.every((pid) => Object.hasOwn(masses, pid)))
      return entry;
    let sum: number = 0;
    for (const pid of ids) sum += masses[pid]!;
    return {
      ...entry,
      form: { ...entry.form, restMass: sum },
    };
  });
}
