import type { ITerrainArea } from "./ITerrainArea";

/** An area in the world with the name that the author knows it by. */
export interface ITerrainPlaced {
  /** Its place in the content, such as `holes.pit`. */
  readonly path: string;

  /** The area. */
  readonly area: ITerrainArea;
}
