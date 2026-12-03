import {
  IAutoMovieClip,
  IAutoMovieModel,
  IAutoMovieMotion,
  IAutoMovieScene,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

export interface IMeasureObstaclesProps {
  scene: IAutoMovieScene;
  motions: Readonly<Record<string, IAutoMovieMotion>>;
  objectMotions: readonly IAutoMovieClip[];
  models: readonly IAutoMovieModel[];
  out: IAutoMovieViolationAppendSink;
}
