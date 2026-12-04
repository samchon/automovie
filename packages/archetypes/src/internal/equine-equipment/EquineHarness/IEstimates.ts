import type { IEstimatesPad } from "./IEstimatesPad";
import type { IEstimatesTerret } from "./IEstimatesTerret";
import type { IEstimatesBlinker } from "./IEstimatesBlinker";

/** The `ESTIMATES`. */
export interface IEstimates {
  strap: number;
  pad: Readonly<IEstimatesPad>;
  terret: Readonly<IEstimatesTerret>;
  ring: number;
  blinker: Readonly<IEstimatesBlinker>;
  arc: number;
}
