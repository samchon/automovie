import type { IAutoMovieStagingRelation } from "@automovie/interface";

import type { ICompilationInput } from "../../motion-archive/ICompilationInput";

/** Resolved timed attachment relations and their support/base metadata. */
export interface IBuiltAttachments {
  readonly attachmentPairs?: ICompilationInput["attachmentPairs"];
  readonly relations: readonly IAutoMovieStagingRelation[];
  readonly metadataById: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;
}
