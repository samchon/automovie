import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentSpine } from "../../templates/spine/AutoMovieEnvironmentSpine";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareSpine(
  props: AutoMovieEnvironmentSpine.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey, ...child } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [],
    children: [{
      ...child,
      repeat: {
        keys, byKey,
        relation: { type: "path", path: props.course, spacing: props.spacing },
      },
    }],
  });
  return space;
}
