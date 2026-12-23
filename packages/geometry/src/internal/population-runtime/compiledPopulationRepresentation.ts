import { AutoMovieGeometryProductionModelOperations } from "../../operations/AutoMovieGeometryProductionModelOperations";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieModelLod,
} from "@automovie/interface";

import { compiledLodModelDigest } from "./compiledLodModelDigest";

const productionRuntimeModelId = AutoMovieGeometryProductionModelOperations.productionRuntimeModelId;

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
  return {
    lod,
    projectionRadius: Math.max(
      0.01,
      ...lod.map(
        (item: IAutoMovieCompiledFormationLod): number =>
          props.projectionRadii.get(item.model) ??
          props.projectionRadii.get(props.model) ??
          0.5,
      ),
    ),
  };
}
