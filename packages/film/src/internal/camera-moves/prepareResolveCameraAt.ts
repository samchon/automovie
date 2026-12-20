import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolveCameraAt,
  IAutoMovieResolvedCamera,
  IAutoMovieShotDisplay,
} from "@automovie/interface";

import { bindCameraTracks } from "./bindCameraTracks";

const prepareTracks = AutoMovieGeometryKeyframesOperations.prepareTracks;

export function prepareResolveCameraAt(
  base: IAutoMovieResolveCameraAt.IBase,
  cameraMotion: IAutoMovieShotDisplay["cameraMotion"],
  cameraId: string,
  clipPath?: string,
): (time: number) => IAutoMovieResolvedCamera {
  if (cameraMotion === null)
    return (): IAutoMovieResolvedCamera => ({
      position: base.translation,
      rotation: base.rotation,
    });
  return bindCameraTracks(
    base,
    prepareTracks(cameraMotion, clipPath),
    cameraId,
  );
}
