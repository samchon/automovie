import type { IAutoMovieEnvironmentFurnishing } from "@automovie/interface";

import type { AutoMovieEnvironmentFocus } from "../../templates/focus/AutoMovieEnvironmentFocus";
import { AutoMovieEnvironmentRoom } from "../../templates/room/AutoMovieEnvironmentRoom";

export function declareFocus(
  props: AutoMovieEnvironmentFocus.IProps,
): IAutoMovieEnvironmentFurnishing {
  const { room, focus, stations } = props;
  return AutoMovieEnvironmentRoom.furnishedRoom({
    room,
    pieces: [
      focus,
      {
        ...stations,
        relation: { ...stations.relation, type: "outline", of: focus.id, facing: "toward" },
      },
    ],
  });
}
