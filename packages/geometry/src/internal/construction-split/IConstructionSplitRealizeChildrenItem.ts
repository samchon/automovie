
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

export interface IConstructionSplitRealizeChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IConstructionSplitRealizeRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IBand;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
