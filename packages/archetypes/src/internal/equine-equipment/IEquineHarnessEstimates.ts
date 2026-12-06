import type { IEquineHarnessEstimatesPad } from "./IEquineHarnessEstimatesPad";
import type { IEquineHarnessEstimatesTerret } from "./IEquineHarnessEstimatesTerret";
import type { IEquineHarnessEstimatesBlinker } from "./IEquineHarnessEstimatesBlinker";

/** The `ESTIMATES`. */
export interface IEquineHarnessEstimates {
  strap: number;
  pad: Readonly<IEquineHarnessEstimatesPad>;
  terret: Readonly<IEquineHarnessEstimatesTerret>;
  ring: number;
  blinker: Readonly<IEquineHarnessEstimatesBlinker>;
  arc: number;
}
