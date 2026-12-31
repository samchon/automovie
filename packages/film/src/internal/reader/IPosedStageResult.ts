import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
} from "@automovie/interface";

/** The selected layout, its pose findings and the placements it already moved. */
export interface IPosedStageResult {
  readonly pose?: ReturnType<IAutoMovieCompilerEnvironment["pose"]>;
  readonly stage: IAutoMovieFilmView["environment"];
  readonly posedPlacementIds: ReadonlySet<string> | null;
}
