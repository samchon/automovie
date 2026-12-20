import type { IAutoMovieSolidSurface } from "@automovie/interface";

/** Mutable output box carrying the converged surface jet from `solidFootOf`. */
export interface ISolidFootJet {
  value: IAutoMovieSolidSurface.IJet | null;
}
