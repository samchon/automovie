import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";

/*
 * The child side of one split band, as both split forms hold it. The band
 * fields are the ones shared by the binary and fan bands, whose host phase
 * fields differ.
 */
export interface IConstructionSplitRealizeChildRailPublication {
  index: number;
  kind: "start" | "end";
  rail: IConstructionSplitRealizeRail;
  band: Pick<
    IAutoMovieConstructionSplitBand.IStrip,
    "childPhases" | "length" | "chain"
  >;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}
