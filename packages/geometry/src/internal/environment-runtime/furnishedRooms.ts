import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFurnishing,
} from "@automovie/interface";

/** The rooms of buildings by whose name a furnishing asks, or nothing where it states a size. */
export function furnishedRooms(
  { room }: IAutoMovieEnvironmentFurnishing, entries: Iterable<IAutoMovieEnvironmentEntry>,
): readonly IAutoMovieEnvironmentAnchor["path"][] | undefined {
  if (room.type !== "room") return undefined;
  const found: IAutoMovieEnvironmentAnchor["path"][] = [];
  for (const { id, content } of entries) {
    if (!("levels" in content)) continue;
    for (const level of content.levels) for (const { id: name } of level.rooms) {
      const path = [id, level.id, name] as const;
      if (path.join("/") === room.room) found.push(path);
    }
  }
  return found;
}
