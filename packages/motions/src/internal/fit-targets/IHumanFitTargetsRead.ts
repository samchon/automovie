import type { IHumanBodyFitRowsRead } from "../../internal/body-fit/IHumanBodyFitRowsRead";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";

/**
 * A target row and its reading on the target's own body coordinates.
 */
export type IHumanFitTargetsRead = Pick<IHumanBodyFitRowsRead, "row"> & {
  /**
   * The actual scalar read in metres or radians.
   */
  f: (r: IHumanFitTargetsReading) => number;
};
