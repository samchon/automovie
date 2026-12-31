import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieModel,
  IAutoMovieModelLod,
} from "@automovie/interface";

import { productionRuntimeModelId } from "../../operations/AutoMovieGeometryProductionModelOperations";
import type { IPopulationFinding } from "./IPopulationFinding";
import type { TellPopulation } from "./TellPopulation";
import { compiledLodModelDigest } from "./compiledLodModelDigest";
import { modelRootRadius } from "./modelRootRadius";
import { refusePopulation } from "./refusePopulation";

/**
 * Bind one inventory's model tables. Each prototype owns its returned levels. A model
 * with a known digest is not hashed, and one with a stated radius is not measured.
 */
export function preparePopulationRepresentation(
  models: ReadonlyMap<string, IAutoMovieModel>,
  projectionRadii: ReadonlyMap<string, number>,
  modelDigests?: ReadonlyMap<string, string>,
): (
  model: string,
  tiers: readonly IAutoMovieModelLod[],
  tell?: TellPopulation,
) => IAutoMovieCompiledPopulationRepresentation.IResult {
  interface IRadius {
    radius: number | null;
    error?: IPopulationFinding;
  }
  const radii: Map<string, IRadius> = new Map();
  const digests: Map<string, string> = new Map();
  function digest(id: string): string {
    let value: string | undefined = digests.get(id);
    if (value === undefined) {
      value = modelDigests?.get(id) ?? compiledLodModelDigest(models, id);
      digests.set(id, value);
    }
    return value;
  }
  function measure(id: string): number | null {
    const model: IAutoMovieModel | undefined = models.get(id);
    return model === undefined ? null : modelRootRadius(model);
  }
  function radiusOf(id: string): IRadius {
    const known: IRadius | undefined = radii.get(id);
    if (known !== undefined) return known;
    const stated: number | undefined = projectionRadii.get(id);
    const radius: number | null = stated ?? measure(id);
    const result: IRadius = { radius };
    const usable: boolean = radius === null || (radius > 0 && radius < Infinity);
    if (usable === false) {
      result.error = {
        kind: "range",
        path: `projectionRadii[${JSON.stringify(id)}]`,
        shared: true,
        message: `Population model "${id}" has the radius ${radius} m; a size is positive and finite.`,
        value: radius,
      };
      const own: number | null = stated === undefined ? null : measure(id);
      result.radius = own !== null && own > 0 && own < Infinity ? own : null;
    }
    radii.set(id, result);
    return result;
  }
  return (model, tiers, tell = refusePopulation) => {
    const lod: IAutoMovieCompiledFormationLod[] = (
      tiers.length === 0
        ? [{ tier: "full", minimumPixels: 0, deadband: 0, model }]
        : tiers
    ).map((item: IAutoMovieModelLod): IAutoMovieCompiledFormationLod => ({
      ...item,
      modelDigest: digest(item.model),
      runtimeModel: productionRuntimeModelId(item.model),
    }));
    // A repeated occurrence in a different prototype must still report its fault.
    let reported: Set<string> | undefined;
    function read(id: string): IRadius {
      const result: IRadius = radiusOf(id);
      if (result.error !== undefined && !reported?.has(id)) {
        (reported ??= new Set()).add(id);
        tell(result.error);
      }
      return result;
    }
    let projectionRadius: number = 0;
    for (const item of lod) {
      const own: IRadius = read(item.model);
      const used: IRadius = own.radius === null && item.model !== model
        ? read(model)
        : own;
      if (used.radius !== null)
        projectionRadius = Math.max(projectionRadius, used.radius);
      else if (own.error === undefined && used.error === undefined)
        tell({
          kind: "coverage",
          path: `projectionRadii[${JSON.stringify(item.model)}]`,
          shared: true,
          message: `Population model "${item.model}" has no geometry to measure and no stated radius.`,
          value: null,
        });
    }
    return { lod, projectionRadius };
  };
}
