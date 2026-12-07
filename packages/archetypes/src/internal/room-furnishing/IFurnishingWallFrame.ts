/**
 * A wall's heading and its map from run and inward distance to room XZ.
 */
export interface IFurnishingWallFrame {
  /**
   * The heading that faces a piece's front into the room.
   */
  heading: number;

  /**
   * The room-frame X and Z of a point `u` metres along the run from its start
   * corner and `v` metres out from the wall's inner face.
   */
  at: (u: number, v: number) => readonly [x: number, z: number];
}
