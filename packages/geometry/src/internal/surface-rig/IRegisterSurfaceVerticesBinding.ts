import type { IAutoMovieSurfaceRegistry } from "../../geometry/surface/IAutoMovieSurfaceRegistry";


/** A registered vertex key and the callback that binds its sample. */
export interface IRegisterSurfaceVerticesBinding {
  key: string;
  bind: (sample: IAutoMovieSurfaceRegistry.ISweep | null) => void;
}
