import type { IObjectPart } from "../object-parts/IObjectPart";

/** The sizes of a spoked wheel, metres unless stated. */
export interface ICarriageWheelSizes {
  /** Its rolling radius. */
  readonly radius: IObjectPart.Measure;

  /** Radius of the hole for the axle. */
  readonly bore: IObjectPart.Measure;

  /** Width of its tread. */
  readonly width: IObjectPart.Measure;

  /** The nave's radius and its length along the axle. */
  readonly nave: IObjectPart.Measure;
  readonly naveLength: IObjectPart.Measure;

  /** A spoke's radius. */
  readonly spoke: IObjectPart.Measure;

  /** How many spokes it has. */
  readonly spokes: number;

  /** Its color as `#rrggbb`; that of wood when absent. */
  readonly color?: string;
}
