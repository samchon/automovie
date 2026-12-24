import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** An addition whose names and numbers were read. */
export type AdditionStatement = Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "addition" }>;
