import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftChart } from "./ILoftChart";
import type { measureLoftRows } from "./measureLoftRows";

/** A part where it stands in a composition, with the chart of its solid. */
export interface ILoftStand {
  readonly part: ILoftComposition.IPart;
  readonly chart: ILoftChart;
  readonly rows: ReturnType<typeof measureLoftRows>;
}
