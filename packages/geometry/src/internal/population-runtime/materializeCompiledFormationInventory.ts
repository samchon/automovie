import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationDesign,
  IAutoMovieMaterializeCompiledFormationInventory,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import type { TellPopulation } from "./TellPopulation";
import { compileEachPopulation } from "./compileEachPopulation";
import { materializeCompiledFormation } from "./materializeCompiledFormation";

export function materializeCompiledFormationInventory(
  props: IAutoMovieMaterializeCompiledFormationInventory.IProps,
  tell?: TellPopulation,
): Readonly<Record<string, IAutoMovieCompiledFormation>> {
  return compileEachPopulation(
    [...props.formations]
      .sort(
        (
          [left]: [string, IAutoMovieFormationDesign],
          [right]: [string, IAutoMovieFormationDesign],
        ): number => AutoMovieGeometryText.compareCodeUnits(left, right),
      )
      .map(([id, design]) => ({ id, design, path: `formations[${JSON.stringify(id)}]` })),
    (formation, say): IAutoMovieCompiledFormation =>
      materializeCompiledFormation({
        formation,
        models: props.models,
        projectionRadii: props.projectionRadii,
        surfaces: props.surfaces,
      }, say),
    tell,
  );
}
