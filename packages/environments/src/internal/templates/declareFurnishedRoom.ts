import type { IAutoMovieEnvironmentFurnishing } from "@automovie/interface";

import type { AutoMovieEnvironmentRoom } from "../../templates/room/AutoMovieEnvironmentRoom";
import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";

export function declareFurnishedRoom(
  props: AutoMovieEnvironmentRoom.IProps,
): IAutoMovieEnvironmentFurnishing {
  const { pieces, rows, ...layout } = props;
  return {
    ...layout,
    type: "furnishing",
    pieces: pieces?.map(AutoMovieEnvironmentFixture.piece),
    rows: rows?.map((row) => ({
      ...row,
      pieces: row.pieces.map(AutoMovieEnvironmentFixture.piece),
    })),
  };
}
