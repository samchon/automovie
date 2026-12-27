import type { IAutoMovieFilmView } from "@automovie/interface";

// Each read of a staging has its own buffers. Its compiled motion, the environment with its
// draws and lights, and the declarations of the shot are read and never written, so a view
// lends them. Only the camera tables, which a play keeps between its reads, are copied.
export function publishView(
  view: IAutoMovieFilmView,
  shotSecond: number = view.shotSecond,
): IAutoMovieFilmView {
  const { camera, projection, focusPoint, lens, settings } = view;
  return {
    ...view,
    ...structuredClone({ camera, projection, focusPoint, lens, settings }),
    shotSecond,
  };
}
