import type { IEquineHarnessEstimatesBlinker } from "./IEquineHarnessEstimatesBlinker";
import type { IEquineHarnessEstimatesPad } from "./IEquineHarnessEstimatesPad";
import type { IEquineHarnessEstimatesTerret } from "./IEquineHarnessEstimatesTerret";

/** The `ESTIMATES`. */
export interface IEquineHarnessEstimates {
  strap: number;
  pad: Readonly<IEquineHarnessEstimatesPad>;
  terret: Readonly<IEquineHarnessEstimatesTerret>;
  ring: number;
  blinker: Readonly<IEquineHarnessEstimatesBlinker>;
  arc: number;
}
