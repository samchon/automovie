import type { IAutoMovieEnvironmentEntryPlaced, IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type { AutoMovieEnvironmentGround } from "../../templates/ground/AutoMovieEnvironmentGround";

/** Keep each ground point and the object it supports under the same literal name. */
export function declareGround(
  props: AutoMovieEnvironmentGround.IProps,
): IAutoMoviePartSpace {
  const { id, seed, frame, axes, choices, location, terrain, paths, landmarks } = props;
  const terrainId: string = "ground";
  return AutoMovieEnvironmentSite.terrain({
    id,
    layoutId: id,
    terrainId,
    ...(seed === undefined ? {} : { seed }),
    ...(frame === undefined ? {} : { frame }),
    ...(axes === undefined ? {} : { axes }),
    ...(choices === undefined ? {} : { choices }),
    ...(location === undefined ? {} : { location }),
    terrain: {
      ...terrain,
      paths,
      amenities: landmarks.map(({ point }) => point),
    },
    entries: landmarks.map((
      { point, content, by, when, location: source },
    ): IAutoMovieEnvironmentEntryPlaced => ({
      type: "place",
      id: point.id,
      ...(when === undefined ? {} : { when }),
      ...(source === undefined ? {} : { location: source }),
      content,
      place: {
        on: [terrainId, "amenities", point.id],
        ...(by === undefined ? {} : { by }),
      },
    })),
  });
}
