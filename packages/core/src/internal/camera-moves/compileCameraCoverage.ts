import type {
  IAutoMovieCameraCoverageEntry,
  IAutoMovieCameraIntent,
  IAutoMovieCompileCameraCoverage,
  IAutoMovieShotCoverage,
} from "@automovie/interface";

import { compileCameraMove } from "./compileCameraMove";

export function compileCameraCoverage(
  props: IAutoMovieCompileCameraCoverage.IProps,
): IAutoMovieShotCoverage {
  return {
    camera: props.camera.id,
    cameraMotion: compileCameraMove({
      clipId: props.clipId,
      camera: props.camera,
      entries: props.entries,
      shotDuration: props.shotDuration,
      aspect: props.aspect,
      frameRate: props.frameRate,
    }),
    cameraIntent: props.entries.map(
      (entry: IAutoMovieCameraCoverageEntry): IAutoMovieCameraIntent =>
        entry.intent,
    ),
  };
}
