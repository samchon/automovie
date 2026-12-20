import type { IAutoMovieCompilerLocation } from "./IAutoMovieCompilerLocation";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Request-local access to projections of one forest. Track successful and
 * missing reads in their original order. Salsa 72657530fc98, src/input.rs
 * lines 228–242 and src/active_query.rs lines 107–162.
 */
export interface IAutoMovieCompilerQueryContext {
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

  /** Make external observations request-local, even without an intervening edit. */
  untracked(): void;

  /** Record a non-memoized service invocation without changing the query key. */
  service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output;
}

export namespace IAutoMovieCompilerQueryContext {
  /**
   * Project data without authored source positions, including inline nodes.
   * Writable buffers are detached from input storage before crossing this boundary.
   */
  export type IData<Value> = Value extends ArrayBufferView | ArrayBuffer
    ? Value
    : Value extends readonly unknown[]
      ? { readonly [Index in keyof Value]: IData<Value[Index]> }
      : Value extends object
        ? {
            readonly [Name in keyof Value as Name extends "location"
              ? Value[Name] extends IAutoMovieCompilerLocation ? never : Name
              : Name]: IData<Value[Name]>;
          }
        : Value;

  /** A projection bound to a declaration and the revision of this request. */
  export interface IMember<Node extends IAutoMovieDeclaration> {
    readonly id: string;
    /** Absent fields return undefined. A present undefined retains its wrapper. */
    field<Name extends Exclude<keyof Node, "location">>(name: Name): IField<Node[Name]> | undefined;
    /**
     * Follow a literal child path without subscribing to intermediate arrays.
     * A named lookup observes the selected id or its absence. A positional
     * lookup observes that slot. Only reading value observes the full subtree.
     */
    child<Name extends Exclude<keyof Node, "location">>(name: Name): IProjection<NonNullable<Node[Name]>> | undefined;
  }

  export interface IProjection<Value> extends IField<Value> {
    child<Name extends Exclude<keyof Value, "location">>(name: Name): IProjection<NonNullable<Value[Name]>> | undefined;
    /** Refuse duplicate ids. A missing id remains a tracked negative dependency. */
    named(id: Value extends readonly { id: string }[] ? string : never):
      Value extends readonly (infer Element)[] ? IProjection<Element> | undefined : never;
  }

  export interface IField<Value> {
    readonly value: IData<Value>;
  }
}
