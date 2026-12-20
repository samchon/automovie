import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationDesign,
  IAutoMovieMaterializeCompiledFormationInventory,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { materializeCompiledFormation } from "./materializeCompiledFormation";

export function materializeCompiledFormationInventory(
  props: IAutoMovieMaterializeCompiledFormationInventory.IProps,
): Readonly<Record<string, IAutoMovieCompiledFormation>> {
  return Object.fromEntries(
    [...props.formations]
      .sort(
        (
          [left]: [string, IAutoMovieFormationDesign],
          [right]: [string, IAutoMovieFormationDesign],
        ): number => AutoMovieGeometryText.compareCodeUnits(left, right),
      )
      .map(
        ([id, formation]: [string, IAutoMovieFormationDesign]): [
          string,
          IAutoMovieCompiledFormation,
        ] => [
          id,
          materializeCompiledFormation({
            formation,
            models: props.models,
            projectionRadii: props.projectionRadii,
            surfaces: props.surfaces,
          }),
        ],
      ),
  );
}
