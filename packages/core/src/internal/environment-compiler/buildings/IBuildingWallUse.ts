/** One wall as a room goes round it, with the room on the left of the way. */
export interface IBuildingWallUse {
  /** Index of the wall in the storey. */
  readonly wall: number;

  /** Whether the room goes along the wall's own direction. */
  readonly forward: boolean;

  /** Name of the room's edge that the wall lies on. */
  readonly edge: string;
}
