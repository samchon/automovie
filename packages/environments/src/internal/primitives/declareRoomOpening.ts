import type { IAutoMovieEnvironmentOpening } from "@automovie/interface";

import type { AutoMovieEnvironmentOpening } from "../../primitives/AutoMovieEnvironmentOpening";

/** State the wall between two rooms and the bare opening through it. */
export function declareRoomOpening(
  props: AutoMovieEnvironmentOpening.IBetweenRooms,
): IAutoMovieEnvironmentOpening {
  const { id, kind, from, to, edge, along, sill, width, height, outline } =
    props;
  return {
    id,
    kind,
    wall: { from, to, ...(edge !== undefined && { edge }) },
    ...(along !== undefined && { along }),
    ...(sill !== undefined && { sill }),
    fill: { type: "void", width, height },
    ...(outline !== undefined && { outline }),
  };
}
