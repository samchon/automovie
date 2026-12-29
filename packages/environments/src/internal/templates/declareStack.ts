import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentStack } from "../../templates/stack/AutoMovieEnvironmentStack";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareStack(
  props: AutoMovieEnvironmentStack.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey, ...child } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [],
    children: [{
      ...child,
      repeat: {
        keys, byKey,
        relation: { type: "chain", step: { xyz: [0, props.height, 0], xyzw: [0, 0, 0, 1] } },
      },
    }],
  });
  return { ...space, links: props.links };
}
