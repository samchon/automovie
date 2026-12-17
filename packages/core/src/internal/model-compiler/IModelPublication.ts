import type { IAutoMovieCompiledModel } from "@automovie/interface";

/** The published parts with their cells, looks, surfaces and leaf stems. */
export interface IModelPublication extends Pick<
  IAutoMovieCompiledModel,
  "parts" | "cells" | "materials" | "surfaces" | "stems"
> {}
