import type { ILoftSolidReading } from "../loft-solid/ILoftSolidReading";

/** Closest place of a loft to a point, and where it lies on the loft's chart. */
export interface ILoftPlace extends ILoftSolidReading {
  /** The place on the curved skin. */
  readonly at: readonly [number, number, number];
  /** How far it stands off the flat triangle there. */
  readonly rise: number;
  /** Cell of the chart. */
  readonly cell: number;
  /** Sketch number along the part. */
  readonly station: number;
  /** Share around it. */
  readonly turn: number;
}
