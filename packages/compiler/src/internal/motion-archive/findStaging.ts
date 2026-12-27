import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readStaging } from "../staging/readStaging";
import type { ICompilationInput } from "./ICompilationInput";

/** Read a declared staging, or tell which ones its scope has. */
export function findStaging(
  context: IAutoMovieCompilerQueryContext,
  { id, scope }: Pick<ICompilationInput, "id" | "scope">,
  producer: string,
  includeReport: boolean = true,
): IAutoMovieStagingResult<IAutoMovieStaging> {
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging> | undefined = context.member(
    "staging",
    id,
    scope,
  );
  if (member)
    return { success: true, value: readStaging(member, includeReport) };
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "compiler",
        producer,
        kind: "reference",
        severity: "error",
        segments: [],
        path: "",
        sources: [],
        iterations: [],
        value: id,
        expected: "One declared staging",
        reason: "The selected staging is absent in this scope.",
        fix: "Choose a declared id in the selected scope or supply the missing declaration.",
        feasible: {
          kind: "alternatives",
          values: context.index("staging", scope).map((one): string => one.id),
        },
      },
    ],
  };
}
