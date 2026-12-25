import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieModel,
  IAutoMovieModelLod,
} from "@automovie/interface";

import * as AutoMovieGeometryProductionModelOperations from "../../operations/AutoMovieGeometryProductionModelOperations";
import type { TellPopulation } from "./TellPopulation";
import { compiledLodModelDigest } from "./compiledLodModelDigest";
import { modelRootRadius } from "./modelRootRadius";
import { refusePopulation } from "./refusePopulation";

const productionRuntimeModelId = AutoMovieGeometryProductionModelOperations.productionRuntimeModelId;

/**
 * Bind a population's levels to their models and find the radius they are drawn
 * within: the one the caller states for a model, or the reach of its own surface.
 * A level whose model has neither takes its base model's. Without that the size
 * is unknown: it is told and counts as zero, the extent of the places alone.
 */
export function compiledPopulationRepresentation(
  props: IAutoMovieCompiledPopulationRepresentation.IProps,
  tell: TellPopulation = refusePopulation,
): IAutoMovieCompiledPopulationRepresentation.IResult {
  const lod: IAutoMovieCompiledFormationLod[] = (
    props.tiers.length === 0
      ? [
          {
            tier: "full",
            minimumPixels: 0,
            deadband: 0,
            model: props.model,
          },
        ]
      : props.tiers
  ).map(
    (item: IAutoMovieModelLod): IAutoMovieCompiledFormationLod => ({
      ...item,
      modelDigest: compiledLodModelDigest(props.models, item.model),
      runtimeModel: productionRuntimeModelId(item.model),
    }),
  );
  const known: Map<string, number | null> = new Map();
  const wrong: Set<string> = new Set();
  function radiusOf(id: string): number | null {
    let radius: number | null | undefined = known.get(id);
    if (radius !== undefined) return radius;
    const model: IAutoMovieModel | undefined = props.models.get(id);
    const stated: number | undefined = props.projectionRadii.get(id);
    const measured = (): number | null =>
      model === undefined ? null : modelRootRadius(model);
    radius = stated ?? measured();
    if (radius !== null && !(radius > 0 && radius < Infinity)) {
      tell({
        kind: "range",
        path: `projectionRadii[${JSON.stringify(id)}]`,
        shared: true,
        message: `Population model "${id}" has the radius ${radius} m; a size is positive and finite.`,
        value: radius,
      });
      wrong.add(id);
      const own: number | null = stated === undefined ? null : measured();
      radius = own !== null && own > 0 && own < Infinity ? own : null;
    }
    known.set(id, radius);
    return radius;
  }
  return {
    lod,
    projectionRadius: Math.max(
      ...lod.map((item: IAutoMovieCompiledFormationLod): number => {
        const radius: number | null =
          radiusOf(item.model) ?? radiusOf(props.model);
        if (
          radius === null && !wrong.has(item.model) && !wrong.has(props.model)
        )
          tell({
            kind: "coverage",
            path: `projectionRadii[${JSON.stringify(item.model)}]`,
            shared: true,
            message: `Population model "${item.model}" has no geometry to measure and no stated radius.`,
            value: null,
          });
        return radius ?? 0;
      }),
    ),
  };
}
