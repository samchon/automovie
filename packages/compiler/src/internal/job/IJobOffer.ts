import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { IAutoMovieCompilerJobRequest } from "../../session";

/** The bytes a waiting verifier can inspect independently of the last verdict. */
export interface IJobOffer {
  readonly product: IAutoMovieCompilerJobRequest.IResult;
  /** A refused hit can be rebuilt. Only fresh bytes await publication. */
  readonly source: "stored" | "fresh" | "published";
  /** Generation observed before the build, including null for a miss. */
  readonly generation: string | null;
  /** Common storage warnings accumulated before publishing this offer. */
  readonly warnings: readonly IAutoMovieCompilerFinding<IAutoMovieCompilerJobRequest.FindingKind>[];
}
