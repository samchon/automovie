import type { IAutoMovieStagingRelation } from "@automovie/interface";

/** Resolved timed attachment relations and their support/base metadata. */
export interface IBuiltAttachments {
  readonly relations: readonly IAutoMovieStagingRelation[];
  readonly metadataById: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;
}
