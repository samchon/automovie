import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { TRACE_PROJECTION } from "../records/TRACE_PROJECTION";
import { readStaging } from "../staging/readStaging";
import { COMPILATION } from "./COMPILATION";
import type { ICompilationInput } from "./ICompilationInput";
import { findStaging } from "./findStaging";

/**
 * Make the compile of a declared staging one computation of the session. So what it
 * read is known as a whole, and an answer of an earlier process can take its place.
 */
export function recordCompilation(
  records: IAutoMovieCompilerRecords,
  service: AutoMovieCompilerStagingCompilation.ICompile | {
    readonly compile: (
      context: IAutoMovieCompilerQueryContext,
      input: ICompilationInput,
    ) => ReturnType<AutoMovieCompilerStagingCompilation.ICompile>;
  },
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
    identity: Object.assign(
      ({ id, scope }: ICompilationInput) => scopedDeclarationKey(id, scope),
      { [TRACE_PROJECTION]: {
        reader: "stagingCompilation.reportResult",
        source: "stagingCompilation.checkedReport",
      } },
    ),
    compute(context, input) {
      if (typeof service !== "function") return service.compile(context, input);
      const { continues, demand } = input;
      const found = findStaging(context, input, "staging.compile");
      if (!found.success) return found;
      return service(context, {
        staging: readStaging(found.value),
        ...(continues && { continues }),
        ...(demand && { demand }),
      });
    },
  });
}
