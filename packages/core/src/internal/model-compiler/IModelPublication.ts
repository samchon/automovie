import type { IAutoMovieCompiledModel } from "@automovie/interface";

/** The published parts with their cells, looks and surfaces. */
export interface IModelPublication extends Pick<
  IAutoMovieCompiledModel,
  "parts" | "cells" | "materials" | "surfaces"
> {}
