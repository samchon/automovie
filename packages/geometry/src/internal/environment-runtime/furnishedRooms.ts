import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFurnishing,
} from "@automovie/interface";

/** Resolve only the selected tuple. Its owner publishes the room interior during drafting. */
export function furnishedRooms(
  { room }: IAutoMovieEnvironmentFurnishing,
): readonly IAutoMovieEnvironmentAnchor["path"][] | undefined {
  return room.type === "room" ? [room.room] : undefined;
}
