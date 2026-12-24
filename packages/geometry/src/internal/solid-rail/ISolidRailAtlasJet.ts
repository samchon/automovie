import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** Mutable output box carrying the converged host jet from `solidRailSolveAtlas`. */
export interface ISolidRailAtlasJet {
  jet: IAutoMovieSolidSurface.IJet | null;
  warned: boolean;
}
