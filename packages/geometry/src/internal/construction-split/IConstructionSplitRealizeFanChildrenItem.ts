import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionSplitBand,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";

export interface IConstructionSplitRealizeFanChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IConstructionSplitRealizeRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IFan;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
