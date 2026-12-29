import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentCourt } from "../../templates/court/AutoMovieEnvironmentCourt";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareCourt(
  props: AutoMovieEnvironmentCourt.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey, ...child } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [],
    children: [props.middle, {
      ...child,
      repeat: {
        keys, byKey,
        relation: { type: "ring", radius: props.radius, axis: "y", closed: true },
      },
    }],
  });
  return space;
}
