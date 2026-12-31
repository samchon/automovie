import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareSpace(
  props: AutoMovieEnvironmentSpace.IProps,
): IAutoMoviePartSpace {
  return { ...props, type: "space" };
}
