import type { IAutoMovieSolidCycle } from "@automovie/interface";

/** The writable rail vertices and the original chart coordinates at each column. */
export interface ISplitRailVertices {
  indices: number[];
  chart: IAutoMovieSolidCycle.ICycle["chart"];
  closing: IAutoMovieSolidCycle.ICycle["chart"][number];
}
