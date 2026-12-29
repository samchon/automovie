import type { IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { AutoMovieEnvironmentFocus } from "../../templates/focus/AutoMovieEnvironmentFocus";
import type { AutoMovieEnvironmentStations } from "../../templates/focus/AutoMovieEnvironmentStations";

export function declareFocusSpace(
  { id, stations, focus, sites, room }: AutoMovieEnvironmentStations.IProps,
): IAutoMoviePartSpace {
  const content = AutoMovieEnvironmentFocus.compose({ room, stations, focus });
  return {
    ...AutoMovieEnvironmentSpace.compose({
      id, places: [],
      layout: { id, type: "environment", entries: [{ id, type: "place", content }] },
    }),
    stations: stations.relation.keys.map((key) => ({
      ...sites, id: key, anchor: [id, stations.id, key], focus: [id, focus.id],
    })),
  };
}
