import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../session";
import type { IAnswer } from "./IAnswer";
import type { IBinding } from "./IBinding";
import type { IDefinition } from "./IDefinition";
import type { IMemory } from "./IMemory";
import type { IPlace } from "./IPlace";
import type { IRead } from "./IRead";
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

  /**
   * Make a computation callable. A call that names seconds gets only this part of
   * the answer and is left alone by a change outside them.
   */
  register<Key, Value, Kind extends string, Mode extends "content" | "occurrence", Fallback = null>(
    definition: IDefinition<Key, Value, Kind, Mode, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    seconds?: IAutoMovieMotionInterval,
  ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;

  /** The declarations that an operation sees. Its `base` is another object after each edit. */
  seen(context: IAutoMovieCompilerQueryContext): IPlace;

  /**
   * List what an answer rests on in the declarations. The operation has called the
   * computation with this input before.
   */
  inputsOf(
    context: IAutoMovieCompilerQueryContext,
    name: string,
    input: unknown,
  ): readonly IRead[];

  /**
   * Take an answer that another process made, if everything that it read there is
   * equal here. Only then is it asked for. Answers whether it was taken.
   */
  adopt(context: IAutoMovieCompilerQueryContext, props: {
    readonly name: string;
    readonly input: unknown;
    readonly reads: readonly IRead[];
    readonly answer: () => IAnswer | undefined;
  }): boolean;

  /** Give up all answers, declarations and pins. What was answered stays readable. */
  close(): void;
}
