/**
 * A room of a building in the same environment, whose outline, walls and
 * openings the pieces keep. The entry then states no `place`, because it stands
 * on the room's anchor.
 */
export interface IAutoMovieEnvironmentRoomSpaceRoom {
  /** Discriminator. */
  type: "room";

  /** The room's anchor, such as `house/ground/kitchen`. */
  room: string;
}
