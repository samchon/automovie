import type { IAutoMovieFilmView } from "@automovie/interface";

// Motion already gives each read its own writable buffers. Only the shared
// shot data crosses a retained-reader ownership boundary here.
export function publishView(view: IAutoMovieFilmView, shotSecond: number = view.shotSecond): IAutoMovieFilmView {
  const { performance, ...shot } = view;
  return { ...structuredClone(shot), performance, shotSecond };
}
