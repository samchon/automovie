import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** Mutable output box carrying the converged surface jet from `solidFootOf`. */
export interface ISolidFootJet {
  value: IAutoMovieSolidSurface.IJet | null;
}
