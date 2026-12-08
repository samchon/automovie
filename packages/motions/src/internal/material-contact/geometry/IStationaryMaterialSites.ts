import type { IAutoMovieHumanoidSurfaces } from "@automovie/interface";

/** The finite receiving surfaces for one contact between two performers. */
export interface IStationaryMaterialSites {
  first: IAutoMovieHumanoidSurfaces.IFrame;
  second: IAutoMovieHumanoidSurfaces.IFrame;
}
