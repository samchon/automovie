import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

/** The body drawing supplies the side after fitting each independent band. */
export interface IHumanBandFindings {
  readonly node: string;
  readonly notes: IAutoMovieConstructionDiagnostic[];
}
