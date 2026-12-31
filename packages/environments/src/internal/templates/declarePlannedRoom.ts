import type { IAutoMovieEnvironmentFurnishing, IAutoMovieEnvironmentPiece } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import type { AutoMovieEnvironmentRoom } from "../../templates/room/AutoMovieEnvironmentRoom";

export function declarePlannedRoom(
  { room, slots, overrides }: AutoMovieEnvironmentRoom.IPlan,
): IAutoMovieEnvironmentFurnishing {
  const absent: string[] = [];
  const pieces: IAutoMovieEnvironmentPiece[] = [];
  for (const [id, slot] of Object.entries(slots)) {
    const { model, relation, clear, prop } = slot;
    if (slot.optional === true && model === undefined) absent.push(id);
    else pieces.push(AutoMovieEnvironmentFixture.piece({ id, model: model!, relation, clear, prop }));
  }
  return {
    type: "furnishing", room, pieces,
    ...(absent.length > 0 && { absent }),
    ...(overrides === undefined ? {} : { overrides }),
  };
}
