import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../session";
import type { IBinding } from "./IBinding";
import type { IMemory } from "./IMemory";
import type { IPlace } from "./IPlace";
import type { ISourcePin } from "./ISourcePin";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";

/** The declarations of all entries of a session and the answers that were made from them. */
export interface IDatabase {
  readonly store: IStore;

  /** Aborted when the session closes. */
  readonly signal: AbortSignal;
  memory(): IMemory;

  /** The declarations of an entry now. Undefined when the session is closed. */
  snapshot(entry: string): IForest | undefined;

  /**
   * Replace all declarations of an entry, or edit some of them. What is wrong is left out
   * and told; the rest is done. Answers whether anything changed.
   */
  submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null>;

  /** Keep the declarations of an entry as they are now. */
  pin(entry: string): ISourcePin;

  /** Ask an entry or a pin, with these declarations laid over it. They are copied now. */
  bind(
    source: string | ISourcePin,
    locals: readonly IAutoMovieDeclaration[],
  ): IBinding;

  /** Make a computation callable. */
  register<Key, Value, Kind extends string, Fallback = null>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<Key>,
  ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;

  /** Return a registry whose registered queries share only within `installation`. */
  scopeRegistry(installation: string): IAutoMovieCompilerRegistry;

  /** Allocate a fresh own-data plain record tracked as non-collection by this session alone. */
  plainRecord<T extends Readonly<Record<string, unknown>>>(
    fields: T,
  ): { -readonly [K in keyof T]: T[K] };

  /** The declarations that an operation sees. Its `base` is another object after each edit. */
  seen(context: IAutoMovieCompilerQueryContext): IPlace;

  /** Give up all answers, declarations and pins. What was answered stays readable. */
  close(): void;
}
