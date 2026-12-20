import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Request-local access to projections of one forest. Track successful and
 * missing reads in their original order. Salsa 72657530fc98, src/input.rs
 * lines 228–242 and src/active_query.rs lines 107–162.
 */
export interface IAutoMovieCompilerQueryContext {
  /** Resolve all cause paths from this use in the current source, including on a hit. */
  report<Value, Kind extends string>(
    result: IAutoMovieCompilerRegistry.IResult<Value, Kind>,
    use: IAutoMovieCompilerQueryContext.IUse,
  ): IAutoMovieCompilerResult<Value, Kind>;

  /** One exact scope, root if omitted. Lexical search records each nearer miss. */
  member<Type extends IAutoMovieDeclaration["type"]>(
    type: Type,
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, { type: Type }>> | undefined;

  /** Track membership and order independently of each member's fields. */
  index<Type extends IAutoMovieDeclaration["type"]>(
    type: Type,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, { type: Type }>>[];

  /** Make an external observation invalidate the current memo on the next edit. */
  untracked(): void;

  /** Record a non-memoized service invocation without changing the query key. */
  service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output;
}

export namespace IAutoMovieCompilerQueryContext {
  /** Numeric indices and literal property names stay distinct. */
  export interface IUse {
    readonly segments: readonly (string | number)[];
    readonly iterations: readonly number[];
  }

  /** A projection bound to a declaration and the revision of this request. */
  export interface IMember<Node extends IAutoMovieDeclaration> {
    readonly id: string;
    /** Absent fields return undefined. A present undefined retains its wrapper. */
    field<Name extends keyof Node>(name: Name): { readonly value: Node[Name] } | undefined;
  }
}
