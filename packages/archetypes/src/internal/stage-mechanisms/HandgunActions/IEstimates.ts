import type { IEstimatesDoor } from "./IEstimatesDoor";
import type { IEstimatesTrigger } from "./IEstimatesTrigger";

/** The `ESTIMATES`. */
export interface IEstimates {
  bore: number;
  spur: number;
  chamber: number;
  cylinder: number;
  gate: number;
  stock: number;
  fore: number;
  grip: number;
  density: number;
  frame: number;
  barrel: number;
  hammer: number;
  tip: number;
  door: Readonly<IEstimatesDoor>;
  trigger: Readonly<IEstimatesTrigger>;
  sight: number;
}
