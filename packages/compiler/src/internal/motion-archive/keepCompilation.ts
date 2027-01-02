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
import type { IBinding } from "../records/IBinding";
import type { IDatabase } from "../records/IDatabase";
import type { IPlace } from "../records/IPlace";
import { keepResult } from "../records/keepResult";
import type { ICompilationInput } from "./ICompilationInput";
import { locateCompilation } from "./locateCompilation";
import { tellBeside } from "./tellBeside";

/** Keep the compilation of a staging like any other result. The places in it are those of today. */
export async function keepCompilation(props: {
  readonly database: Pick<IDatabase, "seen" | "store" | "snapshot">;
  readonly identity: AutoMovieCompiler.IProps["identity"];

  /** The request, with a staging that is used only here laid over it. */
  readonly request: Pick<IAutoMovieCompilerRequest, "run">;

  /** The selected staging. */
  readonly staging: Pick<ICompilationInput, "id" | "scope">;

  /** Read what is compiled and what is wrong with the request itself, which is told with either answer and is not stored. */
  readonly open: (context: IAutoMovieCompilerQueryContext) => {
    readonly input: ICompilationInput;
    readonly told: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  };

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
  const { database, identity, request, staging, open, compile, storage }: typeof props = props;
  const { id, scope }: typeof staging = staging;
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
  const binding = request.run as Partial<IBinding>;
  const kept = await keepResult({
    store: database.store,
    identity,
    entry: begun.value.entry,
    segments: ["staging", id],
    look: (source = begun.value.entry) => {
      if (binding.isClosed?.()) return null;
      const forest = database.snapshot(source);
      if (!forest || binding.isClosed?.()) return null;
      if (source === begun.value.entry && binding.pinned) return begun.value.base.stamp;
      return forest.production ?? forest.stamp;
    },
    request: {
      key: ["staging", scope, id],
      run: () =>
        request.run<IAutoMovieStagingCompilation, AutoMovieStagingFindingKind, IAutoMovieStagingCompilation | null>(
          site,
          (context) => {
            const { input, told }: ReturnType<typeof open> = open(context);
            return tellBeside(
              locateCompilation(
                database.seen(context),
                input,
                compile(context, input),
              ),
              told,
            );
          },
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
