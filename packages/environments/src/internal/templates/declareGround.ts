import type {
  IAutoMovieEnvironmentEntryPlaced,
  IAutoMovieEnvironmentGroundPoint,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type { AutoMovieEnvironmentGround } from "../../templates/ground/AutoMovieEnvironmentGround";

/** Keep each ground point and the object it supports under the same literal name. */
export function declareGround(
  props: AutoMovieEnvironmentGround.IProps,
): IAutoMoviePartSpace {
  const { id, seed, frame, axes, choices, location, terrain, paths, landmarks } = props;
  const terrainId: string = "ground";
  const amenities = new Array<IAutoMovieEnvironmentGroundPoint>(landmarks.length);
  const entries = landmarks.map((
    { point, content, by, when, location: source }, index,
  ): IAutoMovieEnvironmentEntryPlaced => {
    const name = point.id;
    amenities[index] = point;
    return {
      type: "place",
      id: name,
      ...(when === undefined ? {} : { when }),
      ...(source === undefined ? {} : { location: source }),
      content,
      place: {
        on: [terrainId, "amenities", name],
        ...(by === undefined ? {} : { by }),
      },
    };
  });
  return AutoMovieEnvironmentSite.terrain({
    id,
    layoutId: id,
    terrainId,
    ...(seed === undefined ? {} : { seed }),
    ...(frame === undefined ? {} : { frame }),
    ...(axes === undefined ? {} : { axes }),
    ...(choices === undefined ? {} : { choices }),
    ...(location === undefined ? {} : { location }),
    terrain: { ...terrain, paths, amenities },
    entries,
  });
}
