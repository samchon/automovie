import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSetDesign,
  IAutoMovieMaterializeCompiledInstanceSetInventory,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationRuntime as SharedPopulationRuntime } from "@automovie/geometry";
const materializeCompiledInstanceSet = SharedPopulationRuntime.materializeCompiledInstanceSet;

export function materializeCompiledInstanceSetInventory(
  props: IAutoMovieMaterializeCompiledInstanceSetInventory.IProps,
): Readonly<Record<string, IAutoMovieCompiledInstanceSet>> {
  return Object.fromEntries(
    [...props.world.instanceSets]
      .sort(
        (
          left: IAutoMovieInstanceSetDesign,
          right: IAutoMovieInstanceSetDesign,
        ): number => AutoMovieGeometryText.compareCodeUnits(left.id, right.id),
      )
      .map(
        (
          instanceSet: IAutoMovieInstanceSetDesign,
        ): [string, IAutoMovieCompiledInstanceSet] => [
          instanceSet.id,
          materializeCompiledInstanceSet({
            instanceSet,
            world: props.world,
            models: props.models,
            projectionRadii: props.projectionRadii,
          }),
        ],
      ),
  );
}
