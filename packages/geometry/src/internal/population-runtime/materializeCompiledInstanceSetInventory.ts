import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSetDesign,
  IAutoMovieMaterializeCompiledInstanceSetInventory,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import type { TellPopulation } from "./TellPopulation";
import { compileEachPopulation } from "./compileEachPopulation";
import { materializeCompiledInstanceSet } from "./materializeCompiledInstanceSet";

export function materializeCompiledInstanceSetInventory(
  props: IAutoMovieMaterializeCompiledInstanceSetInventory.IProps,
  tell?: TellPopulation,
): Readonly<Record<string, IAutoMovieCompiledInstanceSet>> {
  return compileEachPopulation(
    props.world.instanceSets
      .map((design: IAutoMovieInstanceSetDesign, index: number) =>
        ({ id: design.id, design, path: `world.instanceSets[${index}]` }))
      .sort((left, right): number => AutoMovieGeometryText.compareCodeUnits(left.id, right.id)),
    (instanceSet, say): IAutoMovieCompiledInstanceSet =>
      materializeCompiledInstanceSet({
        instanceSet,
        world: props.world,
        models: props.models,
        projectionRadii: props.projectionRadii,
      }, say),
    tell,
  );
}
