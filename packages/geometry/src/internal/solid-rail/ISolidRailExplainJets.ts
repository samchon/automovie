import type { IAutoMovieSolidSurface } from "@automovie/interface";

/** Mutable output box carrying the resolved rail jets from `solidRailExplain`. */
export interface ISolidRailExplainJets {
  part: IAutoMovieSolidSurface.IJet | null;
  host: IAutoMovieSolidSurface.IJet | null;
}
