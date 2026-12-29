import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { prepareRoomFaces } from "./prepareRoomFaces";

/**
 * Read the faces of a room, and measure by material what fills its openings.
 *
 * The layout holds the faces already. A model is measured here only, because few who
 * lay out a building ask for its faces.
 *
 * @returns No face for a space that no building encloses.
 */
export function roomFaces(
  state: Pick<IEnvironmentState, "layout" | "drawings" | "rooms">, spaceId: string,
): IAutoMovieEnvironmentRoomFace[] {
  return prepareRoomFaces(state)(spaceId);
}
