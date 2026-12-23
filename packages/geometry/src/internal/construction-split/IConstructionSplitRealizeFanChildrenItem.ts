
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

export interface IConstructionSplitRealizeFanChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IConstructionSplitRealizeRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IFan;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
