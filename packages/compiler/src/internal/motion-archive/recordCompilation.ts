import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { readStaging } from "../staging/readStaging";
import { COMPILATION } from "./COMPILATION";
import type { ICompilationInput } from "./ICompilationInput";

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
    identity: ({ id, scope }) => JSON.stringify([...scope.map((owner) => [owner.type, owner.id]), id]),
    compute(context, { id, scope, continues }) {
      const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging> | undefined =
        context.member("staging", id, scope);
      if (member)
        return compile(context, { staging: readStaging(member), ...(continues && { continues }) });
      return {
        success: false, value: null, errors: [{
          domain: "compiler", producer: "staging.compile", kind: "reference", severity: "error",
          segments: [], path: "", sources: [], iterations: [], value: id,
          expected: "One declared staging", reason: "The selected staging is absent in this scope.",
          fix: "Choose a declared id in the selected scope or supply the missing declaration.",
          feasible: { kind: "alternatives", values: context.index("staging", scope).map((
            one,
          ): string => one.id) },
        }],
      };
    },
  });
}
