import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

/** The ordered solid and physical drawing precision shared by all anatomical joins. */
export interface IHumanJoinSections {
  readonly field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection>;
  readonly accuracyMm: number;
  readonly notes: IAutoMovieConstructionDiagnostic[];
}
