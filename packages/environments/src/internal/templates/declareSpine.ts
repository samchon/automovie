import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentSpine } from "../../templates/spine/AutoMovieEnvironmentSpine";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { childFields } from "./childFields";

export function declareSpine(
  props: AutoMovieEnvironmentSpine.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [],
    children: [{
      ...childFields(props.cells),
      repeat: {
        keys, byKey,
        relation: { type: "path", path: props.course, spacing: props.spacing },
      },
    }],
  });
  return space;
}
