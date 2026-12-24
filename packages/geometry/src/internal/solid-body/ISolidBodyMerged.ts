import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";

/** A merge with the grid its normal check read on the blend face it adds. */
export interface ISolidBodyMerged extends IAutoMovieSolidBody.IMerged {
  /** Null when the published blend was not checked on its whole grid. */
  readings: ISolidGridReadings | null;
}
