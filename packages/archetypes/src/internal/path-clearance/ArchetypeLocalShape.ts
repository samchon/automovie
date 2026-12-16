import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/** One collider in its part's own frame. */
export type ArchetypeLocalShape<S extends IAutoMoviePhysicalShape = IAutoMoviePhysicalShape> =
  S extends IAutoMoviePhysicalShape ? Omit<S, "transform"> : never;
