import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ISkinSection {
  center: IAutoMovieVector3;
  middle?: readonly [number, number];
  normal?: IAutoMovieVector3;
  across: number;
  along: number;
  influences: readonly IAutoMovieModelShapeSkin.IInfluence[];
}
