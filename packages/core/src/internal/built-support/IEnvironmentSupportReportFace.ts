import type { ReadSupportGap } from "./ReadSupportGap";

/*
 * One walkable surface as a support face, by its surface id.
 */
export interface IEnvironmentSupportReportFace {
  /*
   * The surface id.
   */
  id: string;

  /*
   * Its prepared footprint and height read.
   */
  readGap: ReadSupportGap;
}
