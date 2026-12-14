import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionSplitBand,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";

export interface IConstructionSplitRealizeChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IConstructionSplitRealizeRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IBand;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
