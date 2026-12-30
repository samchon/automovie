import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentStack } from "../../templates/stack/AutoMovieEnvironmentStack";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { childFields } from "./childFields";

export function declareStack(
  props: AutoMovieEnvironmentStack.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [],
    children: [{
      ...childFields(props.cells),
      repeat: {
        keys, byKey,
        relation: { type: "chain", step: { xyz: [0, props.height, 0], xyzw: [0, 0, 0, 1] } },
      },
    }],
  });
  return { ...space, links: props.links };
}
