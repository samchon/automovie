import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { COMPILATION } from "./COMPILATION";
import type { ICompilationInput } from "./ICompilationInput";
import { findStaging } from "./findStaging";

/**
 * Make the compile of a declared staging one computation of the session. So what it
 * read is known as a whole, and an answer of an earlier process can take its place.
 */
export function recordCompilation(
  records: IAutoMovieCompilerRecords,
  compile: (
    context: IAutoMovieCompilerQueryContext,
    request: AutoMovieCompilerStagingCompilation.IRequest,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>,
): (
  context: IAutoMovieCompilerQueryContext,
  input: ICompilationInput,
) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  return records.record<
    ICompilationInput, IAutoMovieStagingCompilation, AutoMovieStagingFindingKind, IAutoMovieStagingCompilation | null
  >({
    name: COMPILATION,
    frozen: true,
    settled: true,
    identity: ({ id, scope }) => scopedDeclarationKey(id, scope),
    compute(context, { id, scope, continues, demand }) {
      const found: ReturnType<typeof findStaging> = findStaging(
        context,
        { id, scope },
        "staging.compile",
      );
      return found.success
        ? compile(context, {
            staging: found.value,
            ...(continues && { continues }),
            ...(demand && { demand }),
          })
        : found;
    },
  });
}
