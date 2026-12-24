import type { IAutoMovieFilmView } from "@automovie/interface";

// Each read of a staging has its own buffers, and its compiled motion is read and never
// written. Only the shared shot data crosses a retained-reader ownership boundary here.
export function publishView(
  view: IAutoMovieFilmView,
  shotSecond: number = view.shotSecond,
): IAutoMovieFilmView {
  const { performance, staged, ...shot } = view;
  return {
    ...structuredClone(shot),
    performance,
    ...(staged ? { staged } : {}),
    shotSecond,
  };
}
