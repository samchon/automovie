import type { IAutoMovieCompiledModel, IAutoMovieModelPart } from "@automovie/interface";

import type { IModelRecord } from "./IModelRecord";

/**
 * What the computed products of a model read, without its id, name or look. Two models
 * that differ in those alone have equal content, and so do both sides of a change of
 * colour.
 */
export interface IModelContent extends Pick<
  IModelRecord, "joints" | "links" | "moments" | "runningGear" | "vehicle"
> {
  readonly model: Pick<IAutoMovieCompiledModel, "affordances" | "dimensions" | "entity"> & {
    readonly parts: readonly Pick<IAutoMovieModelPart, "geometry" | "id" | "transform">[];
    readonly provenance: Pick<IAutoMovieCompiledModel["provenance"], "units">;
  };
}
