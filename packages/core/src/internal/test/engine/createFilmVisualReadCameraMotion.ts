import type { IAutoMovieClip } from "@automovie/interface";


/** Preserve the original camera clip topology and caller-authored tracks. */
export function createFilmVisualReadCameraMotion(
  tracks: IAutoMovieClip["tracks"],
): IAutoMovieClip {
  return {
    id: "cam-move",
    name: null,
    duration: 1,
    loop: "none",
    tracks,
  };
}
