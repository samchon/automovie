import type { IPoseCompositionTables } from "./IPoseCompositionTables";

/** A bound ancestor closure and the compact slot of each selected rig row. */
export interface IPoseFrameSelection {
  tables: IPoseCompositionTables;
  slots: Int32Array;
}

