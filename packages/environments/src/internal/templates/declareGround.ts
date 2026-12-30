import type { IAutoMovieEnvironmentEntryPlaced, IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type { AutoMovieEnvironmentGround } from "../../templates/ground/AutoMovieEnvironmentGround";

/** Keep each ground point and the object it supports under the same literal name. */
export function declareGround(
  props: AutoMovieEnvironmentGround.IProps,
): IAutoMoviePartSpace {
  const { id, seed, terrain, paths, landmarks } = props;
  const terrainId: string = "ground";
  return AutoMovieEnvironmentSite.terrain({
    id,
    layoutId: id,
    terrainId,
    ...(seed === undefined ? {} : { seed }),
    terrain: {
      ...terrain,
      paths,
      amenities: landmarks.map(({ point }) => point),
    },
    entries: landmarks.map(({ point, content, by }): IAutoMovieEnvironmentEntryPlaced => ({
      type: "place",
      id: point.id,
      content,
      place: {
        on: [terrainId, "amenities", point.id],
        ...(by === undefined ? {} : { by }),
      },
    })),
  });
}
