import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
} from "@automovie/interface";

import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import type { IModelRecord } from "./IModelRecord";

/**
 * Resolve aggregate mass properties for a model record, computing the deferred
 * inertia tensor on demand from `record.moments` when `record.deferredProperties` is set.
 */
export function resolveModelProperties(
  record: IModelRecord,
): IAutoMovieCompiledModel["properties"] {
  const existing = record.model.properties;
  if (!record.deferredProperties || !existing) return existing;
  const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = Object.values(
    record.moments,
  );
  if (!rows.length) return existing;
  const tensor: number[][] = preparePhysicalInertiaTensor(rows)(
    rows,
    existing.centerOfMass,
  );
  return {
    mass: existing.mass,
    centerOfMass: { ...existing.centerOfMass },
    inertia: {
      xx: tensor[0]![0]!,
      yy: tensor[1]![1]!,
      zz: tensor[2]![2]!,
      xy: tensor[0]![1]!,
      xz: tensor[0]![2]!,
      yz: tensor[1]![2]!,
    },
  };
}
