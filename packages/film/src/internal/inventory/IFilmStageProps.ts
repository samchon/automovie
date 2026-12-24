import type {
  IAutoMovieMeasureRenderSimulation,
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderSubject,
  IAutoMovieRenderTargetSettings,
} from "@automovie/interface";

export interface IFilmStageProps {
  /** The measured subject; only `film` and `scene.medium` are read. */
  subject: IAutoMovieRenderSubject;

  /** The target settings whose drawing buffer the beauty pass draws into. */
  settings?: IAutoMovieRenderTargetSettings;

  /** Draw calls per scene including its shadow views. */
  drawCalls: number;

  /** Triangles per scene including its shadow views. */
  triangles: number;

  /** Appends one owner row. */
  add: IAutoMovieMeasureRenderSimulation.IProps["add"];

  /** Receives a gap for each total the missing raster leaves unknown. */
  gaps: IAutoMovieRenderAnalysisGap[];
}
