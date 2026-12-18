import type { ITerrainArea } from "./ITerrainArea";

/** A statement with its area. */
export interface ITerrainPlanned<Source, Area = ITerrainArea> {
  /** What the author states. */
  readonly source: Source;

  /** Its area. */
  readonly area: Area;
}
