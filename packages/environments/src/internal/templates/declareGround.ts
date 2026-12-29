import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentGround } from "../../templates/ground/AutoMovieEnvironmentGround";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareGround(
  props: AutoMovieEnvironmentGround.IProps,
): IAutoMoviePartSpace {
  const { id, seed, terrain, paths, landmarks } = props;
  return AutoMovieEnvironmentSpace.compose({
    id,
    places: [],
    layout: {
      type: "environment", id,
      ...(seed === undefined ? {} : { seed }),
      entries: [
        {
          type: "place", id: "ground",
          content: {
            ...terrain, type: "terrain", paths,
            amenities: landmarks.map(({ point }) => point),
          },
        },
        ...landmarks.map(({ point, content, by }) => ({
          type: "place" as const, id: point.id, content,
          place: {
            on: ["ground", "amenities", point.id] as const,
            ...(by === undefined ? {} : { by }),
          },
        })),
      ],
    },
  });
}
