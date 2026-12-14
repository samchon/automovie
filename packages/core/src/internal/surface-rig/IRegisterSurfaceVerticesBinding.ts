import type { IAutoMovieSurfaceRegistry } from "@automovie/interface";

/** A registered vertex key and the callback that binds its sample. */
export interface IRegisterSurfaceVerticesBinding {
  key: string;
  bind: (sample: IAutoMovieSurfaceRegistry.ISweep | null) => void;
}
