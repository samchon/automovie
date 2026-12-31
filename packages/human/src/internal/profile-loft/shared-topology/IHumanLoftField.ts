import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

/** A signed reading with the section queries available on a prepared assembly. */
export type IHumanLoftField = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField> &
  Partial<ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection>>;
