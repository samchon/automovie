import type {
  IAutoMovieResolveCameraAt,
  IAutoMovieResolvedCamera,
  IAutoMovieShot,
} from "@automovie/interface";

import { prepareTracks } from "../keyframes/clip-playback/prepareTracks";
import { bindCameraTracks } from "./bindCameraTracks";

export function prepareResolveCameraAt(
  base: IAutoMovieResolveCameraAt.IBase,
  cameraMotion: IAutoMovieShot["cameraMotion"],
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
