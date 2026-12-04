import type { IAutoMovieTransform } from "@automovie/interface";

export function copyContactFrame(frame: IAutoMovieTransform): IAutoMovieTransform {
  return {
    translation: { ...frame.translation },
    rotation: { ...frame.rotation },
    scale: { ...frame.scale },
  };
}
