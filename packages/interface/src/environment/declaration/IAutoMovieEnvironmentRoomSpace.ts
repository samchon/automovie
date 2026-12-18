import type { IAutoMovieEnvironmentRoomSpaceRoom } from "./IAutoMovieEnvironmentRoomSpaceRoom";
import type { IAutoMovieEnvironmentRoomSpaceSize } from "./IAutoMovieEnvironmentRoomSpaceSize";

/** The room to furnish: one of a building's, or a free-standing size. */
export type IAutoMovieEnvironmentRoomSpace =
  | IAutoMovieEnvironmentRoomSpaceRoom
  | IAutoMovieEnvironmentRoomSpaceSize;
