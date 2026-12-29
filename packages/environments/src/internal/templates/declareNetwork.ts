import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentNetwork } from "../../templates/network/AutoMovieEnvironmentNetwork";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareNetwork(
  props: AutoMovieEnvironmentNetwork.IProps,
): IAutoMoviePartSpace {
  const { id, nodes, links } = props;
  return { ...AutoMovieEnvironmentSpace.compose({ id, places: [], children: nodes }), links };
}
