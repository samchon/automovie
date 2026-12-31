import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/** A retained face and its neutral bounds in the sheet hierarchy. */
export interface IMeshSheetEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly face: number;
}
