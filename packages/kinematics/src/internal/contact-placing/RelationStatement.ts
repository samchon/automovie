import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** A relation whose names and numbers were read. */
export type RelationStatement = Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "relation" }>;
