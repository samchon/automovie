import type { IAutoMovieSolidSurface } from "@automovie/interface";

/** Mutable output box carrying the converged host jet from `solidRailSolveAtlas`. */
export interface ISolidRailAtlasJet {
  jet: IAutoMovieSolidSurface.IJet | null;
  warned: boolean;
}
