import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { aggregatePartMass } from "./aggregatePartMass";
import { placePartMass } from "./placePartMass";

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
