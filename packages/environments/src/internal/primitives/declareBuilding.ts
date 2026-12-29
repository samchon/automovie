import type { IAutoMovieEnvironmentBuilding } from "@automovie/interface";

import type { AutoMovieEnvironmentBuilding } from "../../primitives/AutoMovieEnvironmentBuilding";

export function declareBuilding(
  props: AutoMovieEnvironmentBuilding.IProps,
): IAutoMovieEnvironmentBuilding {
  return { ...props, type: "building" };
}
