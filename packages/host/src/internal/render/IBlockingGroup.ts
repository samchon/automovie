import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Blocking episodes of one code with their affected entities and first cursor. */
export interface IBlockingGroup {
  count: number;
  earliest: IAutoMovieInspectionDiagnostics.IObservation;
  readonly paths: Set<string>;
}
