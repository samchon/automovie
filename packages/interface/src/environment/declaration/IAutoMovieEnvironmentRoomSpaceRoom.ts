/**
 * A room of a building in the same environment, whose outline, walls and
 * openings the pieces keep. The entry then states no `place`, because it stands
 * on the room's anchor.
 */
export interface IAutoMovieEnvironmentRoomSpaceRoom {
  /** Discriminator. */
  type: "room";

  /** Three literal names in the same layout. A slash belongs to its name. */
  room: readonly [building: string, level: string, room: string];
}
