import type { IAutoMovieCompilerField } from "./IAutoMovieCompilerField";
import type { IAutoMovieCompilerInput } from "./IAutoMovieCompilerInput";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieCompilerRead } from "./IAutoMovieCompilerRead";

/**
 * Read capabilities during query execution. Inputs maps collections to nodes.
 *
 * Track actual dependencies in read order. See Salsa 72657530fc98,
 * src/input.rs lines 196–208 and src/active_query.rs lines 107–162.
 */
export interface IAutoMovieCompilerContext<Inputs extends object> extends IAutoMovieCompilerRead {
  /** Read one exact scope, defaulting to the root. Track misses before searching parents. */
  member<Collection extends keyof Inputs & string>(
    collection: Collection,
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): IAutoMovieCompilerInput<Collection> | undefined;

  /** Read the whole collection in authored order, including duplicate ids. */
  index<Collection extends keyof Inputs & string>(
    collection: Collection,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerInput<Collection>[];

  /** Absence returns undefined. A present undefined value has a field wrapper. */
  field<Collection extends keyof Inputs & string, Name extends keyof Inputs[Collection]>(
    input: IAutoMovieCompilerInput<Collection>,
    name: Name,
  ): IAutoMovieCompilerField<Inputs[Collection][Name]> | undefined;

  /** Mark the current memo dependent on an untracked read. */
  untracked(): void;

  /** Emit an execution event and call the service without another memo or key. */
  service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output;
}
