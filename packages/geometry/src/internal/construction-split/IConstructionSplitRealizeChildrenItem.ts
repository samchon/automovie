import type { IAutoMovieConstructionBandEdge, IAutoMovieSolidSurface } from "@automovie/interface";

import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";

export interface IConstructionSplitRealizeChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IConstructionSplitRealizeRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IBand;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
