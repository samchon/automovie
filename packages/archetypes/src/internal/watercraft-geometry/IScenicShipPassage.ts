/**
 * A scenic ship's rail and boarding passage (`SCENIC_SHIP_PASSAGE`), metres.
 */
export interface IScenicShipPassage {
  /** The boarding gap's length in the entry-side rail. */
  gap: number;

  /** The walkway's width inboard of the rail. */
  width: number;

  /** The rail's height over the deck. */
  rail: number;

  /** The rail's and posts' radius. */
  radius: number;
}
