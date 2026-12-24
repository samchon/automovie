import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
  IAutoMovieCompilerStorage,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerMotionStoring } from "../../services/AutoMovieCompilerMotionStoring";
import { digest } from "../content";
import { finding } from "../diagnostics/finding";
import type { IAnswer } from "../records/IAnswer";
import type { IDatabase } from "../records/IDatabase";
import type { IPlace } from "../records/IPlace";
import { COMPILATION } from "./COMPILATION";
import type { ICompilationInput } from "./ICompilationInput";
import type { IKeptHead } from "./IKeptHead";
import { describeJoin } from "./describeJoin";
import { describeLayout } from "./describeLayout";
import { locateCompilation } from "./locateCompilation";
import { readKept } from "./readKept";
import { readStored } from "./readStored";
import { tellBeside } from "./tellBeside";
import { writeKept } from "./writeKept";

/**
 * Take the compilation that an earlier process stored, or compile and store it. A
 * fault of the storage costs work and never the motion. A motion that is not all as
 * declared is stored too, and its findings beside it.
 *
 * @reference snowleopard/build (MIT), `src/Build/Trace.hs`, `constructCT`, read on the
 *   branch `master` on 2026-12-23. The method is taken: an answer is used again when
 *   every input that was recorded for it has the same content.
 */
export async function keepCompilation(props: {
  readonly database: Pick<IDatabase, "seen" | "inputsOf" | "adopt">;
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
  IAutoMovieCompilerStaging.IKept, IAutoMovieCompilerFinding<Kind>, IAutoMovieCompilerStaging.IKept | null
>> {
  const { database, identity, request, input, told, compile, storage }: typeof props = props;
  const site: IAutoMovieCompilerRequest.ISite = {
    selection: { target: "staging", id: input.id, scope: input.scope },
  };
  const look = (): ReturnType<typeof request.run<IPlace, never>> =>
    request.run<IPlace, never>(site, (context) => ({
      success: true,
      value: database.seen(context),
    }));
  const begun: ReturnType<typeof look> = look();
  if (!begun.success) return begun;
  const { entry, base }: IPlace = begun.value;
  if (!identity)
    return refuse(entry, input, "storage", "A stored motion is used again only when the session has an identity.");

  const program: string = describeSession(identity(entry));
  const isCurrent = (): boolean => {
    const now: ReturnType<typeof look> = look();
    return now.success &&
      now.value.base === base &&
      describeSession(identity(entry)) === program;
  };
  const address: string = digest([
    "staged-motion",
    entry,
    input.scope,
    input.id,
    describeLayout(),
    program,
  ]);
  const warnings: IAutoMovieCompilerFinding<Kind>[] = [];
  const warn = (reason: string): void => {
    warnings.push({
      ...describe(entry, input, "storage", reason),
      severity: "warning",
    });
  };

  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  let isRead: boolean = true;
  try {
    stored = await storage.read(address);
  } catch (error) {
    isRead = false;
    warn(`The stored motion could not be read: ${String(error)}.`);
  }
  if (!isCurrent())
    return refuse(entry, input, "stale", "The declarations changed while the storage was read.");

  const kept: ReturnType<typeof readKept> | null = stored &&
    readKept(stored.bytes);
  const join: string | null = describeJoin(input.continues);
  if (stored && kept && kept.head.join === join) {
    const load = (): IAnswer | undefined => {
      const loaded: ReturnType<typeof readStored> = readStored(
        kept.stored,
        program,
      );
      return loaded.success ? withFindings(loaded.value, kept.head) : undefined;
    };
    const restored = request.run<
      IAutoMovieStagingCompilation | null, AutoMovieStagingFindingKind, IAutoMovieStagingCompilation | null
    >(site, (context) =>
      database.adopt(context, {
        name: COMPILATION,
        input,
        reads: kept.head.inputs,
        answer: load,
      })
        ? tellBeside(
            locateCompilation(
              database.seen(context),
              input,
              compile(context, input),
            ),
            told,
          )
        : { success: true, value: null },
    );
    if (restored.value !== null)
      return withFindings<IAutoMovieCompilerStaging.IKept, IAutoMovieCompilerFinding<Kind>>(
        { type: "restored", compilation: restored.value, address, size: stored.bytes.length },
        { errors: restored.success ? [] : restored.errors, warnings: restored.warnings ?? [] },
      );
  }

  const made = request.run<IMade, AutoMovieStagingFindingKind, IMade | null>(site, (
    context,
  ) => {
    const bare: ReturnType<typeof compile> = compile(context, input);
    const located: ReturnType<typeof compile> = tellBeside(locateCompilation(database.seen(context), input, bare), told);
    if (bare.value === null || located.value === null)
      return { ...located, value: null } as IAutoMovieStagingResult<IMade>;
    const inputs: IKeptHead["inputs"] = database.inputsOf(context, COMPILATION, input);
    const head: IKeptHead = { inputs, join, errors: bare.success ? [] : bare.errors, warnings: bare.warnings ?? [] };
    return { ...located, value: { bare: bare.value, compilation: located.value, head } };
  });
  if (made.value === null) return {
    success: false, value: null, errors: made.success ? [] : made.errors, ...(made.warnings && { warnings: made.warnings }),
  };

  const { bare, compilation, head } = made.value;
  const written: IAutoMovieStagingResult<Uint8Array> = AutoMovieCompilerMotionStoring.store(
    { compilation: bare, identity: program },
  );
  const bytes: Uint8Array | null = written.success
    ? writeKept(head, written.value)
    : null;
  if (!written.success)
    warn(`The motion cannot be stored: ${written.errors.map((error) => error.reason).join(" ")}`);
  // Without the generation that was read nobody knows what a write would replace.
  if (bytes && isRead)
    try {
      if (
        !(await storage.store({ address, expected: stored?.generation ?? null, bytes }))
      )
        warn("Another process wrote the stored motion first.");
    } catch (error) {
      warn(`The motion could not be stored: ${String(error)}.`);
    }
  if (!isCurrent())
    return refuse(entry, input, "stale", "The declarations changed while the motion was stored.");
  return withFindings<IAutoMovieCompilerStaging.IKept, IAutoMovieCompilerFinding<Kind>>(
    { type: "rebuilt", compilation, address, size: bytes?.length ?? 0 },
    {
      errors: made.success ? [] : made.errors,
      warnings: [...(made.warnings ?? []), ...warnings],
    },
  );
}

type Kind = AutoMovieStagingFindingKind | "stale" | "storage";

/** A motion that was just compiled, as it is stored and as it is answered. */
interface IMade {
  /** Without places in the source. */
  readonly bare: IAutoMovieStagingCompilation;
  readonly compilation: IAutoMovieStagingCompilation;
  readonly head: IKeptHead;
}

/** Name the program and the machine that compile. Another one may compute another last bit. */
function describeSession(
  identity: IAutoMovieCompilerStorage.IIdentity,
): string {
  return JSON.stringify([
    identity.compilerDigest,
    identity.runtime,
    identity.platform,
    identity.architecture,
  ]);
}

/** An answer is a success when nothing in it is otherwise than declared. */
function withFindings<Value, Finding extends IAutoMovieError>(value: Value, { errors, warnings }: {
  readonly errors: readonly Finding[];
  readonly warnings: readonly Finding[];
}): IAutoMovieResult<Value, Finding> {
  const told: { readonly warnings?: readonly Finding[] } = warnings.length > 0
    ? { warnings }
    : {};
  return errors.length > 0
    ? { success: false, value, errors, ...told }
    : { success: true, value, ...told };
}

function describe(
  entry: string, { id }: ICompilationInput, kind: "stale" | "storage", reason: string,
): IAutoMovieCompilerFinding<"stale" | "storage"> {
  return finding(
    kind,
    ["staging", id],
    [],
    entry,
    "Stored bytes of the present declarations",
    reason,
    kind === "stale"
      ? "Ask again."
      : "Check the identity and the storage of the session.",
  );
}

function refuse(
  ...args: Parameters<typeof describe>
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<Kind>> {
  return { success: false, value: null, errors: [describe(...args)] };
}
