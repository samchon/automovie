import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDatabase } from "../records/IDatabase";
import type { IPlace } from "../records/IPlace";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import type { ICompilationInput } from "./ICompilationInput";
import { findStagingRoot } from "./findStagingRoot";

/**
 * Keep an answer about a staging together with the present places of its statements.
 *
 * What answers does not see the places. Their digest is a part of the key instead, so a repeated
 * request finds the located answer, and a line that moved locates again and compiles nothing.
 */
export function recordLocated<Value>(
  records: IAutoMovieCompilerRecords,
  { name, database, ask, locate }: {
    readonly name: string;
    readonly database: Pick<IDatabase, "seen">;
    readonly ask: Ask<Value>;
    readonly locate: (
      seen: IPlace,
      input: ICompilationInput,
      answer: ReturnType<Ask<Value>>,
    ) => ReturnType<Ask<Value>>;
  },
): Ask<Value> {
  const located = records.record<IKey, Value, AutoMovieStagingFindingKind, Value | null>({
    name,
    frozen: true,
    settled: true,
    identity: ({ input: { id, scope } }) => scopedDeclarationKey(id, scope),
    compute: (context, { input }) =>
      locate(database.seen(context), input, ask(context, input)),
  });
  return (context, input) =>
    located(context, {
      input,
      positions: findStagingRoot(database.seen(context), input)?.root.positions ?? null,
    });
}

type Ask<Value> = (
  context: IAutoMovieCompilerQueryContext,
  input: ICompilationInput,
) => IAutoMovieStagingResult<Value, Value | null>;

interface IKey {
  readonly input: ICompilationInput;

  /** Digest of the places in the declaration that holds the staging. */
  readonly positions: string | null;
}
