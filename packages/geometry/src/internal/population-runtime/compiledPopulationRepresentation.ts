import { AutoMovieGeometryProductionModelOperations } from "../../operations/AutoMovieGeometryProductionModelOperations";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieModel,
  IAutoMovieModelLod,
} from "@automovie/interface";

import { compiledLodModelDigest } from "./compiledLodModelDigest";
import { modelRootRadius } from "./modelRootRadius";

const productionRuntimeModelId = AutoMovieGeometryProductionModelOperations.productionRuntimeModelId;

/**
 * Bind a population's levels to their models and find the radius they are drawn
 * within: the one the caller states for a model, or the reach of its own surface.
 * A level whose model has neither takes its base model's; without that the size
 * is unknown and the population is refused.
 */
export function compiledPopulationRepresentation(
  props: IAutoMovieCompiledPopulationRepresentation.IProps,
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
  function radiusOf(id: string): number | null {
    let radius: number | null | undefined = known.get(id);
    if (radius !== undefined) return radius;
    const model: IAutoMovieModel | undefined = props.models.get(id);
    radius =
      props.projectionRadii.get(id) ??
      (model === undefined ? null : modelRootRadius(model));
    if (radius !== null && !(radius > 0 && radius < Infinity))
      throw new Error(
        `Population model "${id}" has the radius ${radius} m; a size is positive and finite.`,
      );
    known.set(id, radius);
    return radius;
  }
  return {
    lod,
    projectionRadius: Math.max(
      ...lod.map((item: IAutoMovieCompiledFormationLod): number => {
        const radius: number | null =
          radiusOf(item.model) ?? radiusOf(props.model);
        if (radius === null)
          throw new Error(
            `Population model "${item.model}" has no geometry to measure and no stated radius.`,
          );
        return radius;
      }),
    ),
  };
}
