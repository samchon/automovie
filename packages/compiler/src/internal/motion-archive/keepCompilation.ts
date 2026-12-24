import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
  IAutoMovieCompilerStorage,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerKeepRequest } from "../../session";
import type { IDatabase } from "../records/IDatabase";
import type { IPlace } from "../records/IPlace";
import { keepResult } from "../records/keepResult";
import type { ICompilationInput } from "./ICompilationInput";
import { locateCompilation } from "./locateCompilation";
import { tellBeside } from "./tellBeside";

/** Keep the compilation of a staging like any other result. The places in it are those of today. */
export async function keepCompilation(props: {
  readonly database: Pick<IDatabase, "seen" | "store">;
  readonly identity: AutoMovieCompiler.IProps["identity"];

  /** The request, with a staging that is used only here laid over it. */
  readonly request: Pick<IAutoMovieCompilerRequest, "run">;
  readonly input: ICompilationInput;

  /** What is wrong with the request itself. It is told with either answer and is not stored. */
  readonly told: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];

  /** The compile as `recordCompilation` made it. */
  readonly compile: (
    context: IAutoMovieCompilerQueryContext, input: ICompilationInput,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>;
  readonly storage: IAutoMovieCompilerStorage;
}): Promise<IAutoMovieResult<
  IAutoMovieCompilerStaging.IKept,
  IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | IAutoMovieCompilerKeepRequest.FindingKind>,
  IAutoMovieCompilerStaging.IKept | null
>> {
  const { database, identity, request, input, told, compile, storage }: typeof props = props;
  const { id, scope }: ICompilationInput = input;
  const site: IAutoMovieCompilerRequest.ISite = {
    selection: { target: "staging", id, scope },
  };
  const look = (): ReturnType<typeof request.run<IPlace, never>> =>
    request.run<IPlace, never>(site, (context) => ({
      success: true,
      value: database.seen(context),
    }));
  const begun: ReturnType<typeof look> = look();
  if (!begun.success) return begun;
  const kept = await keepResult({
    store: database.store,
    identity,
    entry: begun.value.entry,
    segments: ["staging", id],
    look: () => look().value?.base ?? null,
    request: {
      key: ["staging", scope, id],
      run: () =>
        request.run<IAutoMovieStagingCompilation, AutoMovieStagingFindingKind, IAutoMovieStagingCompilation | null>(
          site,
          (context) =>
            tellBeside(
              locateCompilation(database.seen(context), input, compile(context, input)),
              told,
            ),
        ),
    },
    storage,
  });
  return kept.success
    ? { ...kept, value: nameValue(kept.value) }
    : { ...kept, value: kept.value && nameValue(kept.value) };
}

function nameValue({
  value: compilation,
  ...where
}: IAutoMovieCompilerKeepRequest.IKept<IAutoMovieStagingCompilation>): IAutoMovieCompilerStaging.IKept {
  return { ...where, compilation };
}
