import type {
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPopulation,
  IAutoMovieResolveBuiltPlacementBody,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";
import { instanceSetPlacementBounds } from "./instanceSetPlacementBounds";

export function resolvePlacementBody(
  props: IAutoMovieResolveBuiltPlacementBody.IProps,
): IAutoMovieBuiltPlacementBody | null {
  if (props.target.kind === "element") {
    const solids: readonly IAutoMovieSubjectBox[] | null | undefined =
      props.parts(props.target.id);
    const union: IAutoMovieSubjectBox | null =
      solids === null || solids === undefined
        ? null
        : AutoMovieEngineFraming.unionSubjectBoxes(solids);
    if (solids === null || solids === undefined || union === null) return null;
    return {
      bounds: {
        ...union,
        basis:
          union.min.x === union.max.x &&
          union.min.y === union.max.y &&
          union.min.z === union.max.z
            ? "element-origin-point"
            : "element-geometry-bounds",
      },
      solids,
    };
  }
  const id: string = props.target.id;
  const population: IAutoMovieBuiltPopulation | undefined = (
    props.environment.populations ?? []
  ).find(
    (candidate: IAutoMovieBuiltPopulation): boolean => candidate.set.id === id,
  );
  if (population === undefined) return null;
  const bounds: IAutoMovieBuiltPlacementBody["bounds"] = {
    ...instanceSetPlacementBounds(
      population.set,
      population.prototypeBounds,
    ),
    basis: "population-placement-bounds",
  };
  return { bounds, solids: [bounds] };
}
