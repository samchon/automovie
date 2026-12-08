import type {
  IAutoMovieBoxShape,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A lift car part known to be a positioned box primitive. */
export type ILiftBoxPart = IAutoMovieModelPart & {
  geometry: { type: "primitive"; shape: IAutoMovieBoxShape };
  transform: IAutoMovieTransform;
};
