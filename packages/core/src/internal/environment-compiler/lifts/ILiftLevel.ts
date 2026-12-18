import type { IBuildingFill } from "../buildings/IBuildingFill";

/** What a lift builds at the height of one stop, which keeps the next one away. */
export interface ILiftLevel {
  /** The landing doors about the middle of their foot. */
  readonly doors: IBuildingFill;

  /** Least distance between two stops, metres. */
  readonly spacing: number;
}
