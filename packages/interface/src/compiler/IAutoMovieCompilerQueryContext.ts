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
            readonly [Name in keyof Value as IName<Value, Name>]: IData<Value[Name]>;
          }
        : Value;

  /** Only a source position is metadata. Dictionary keys remain literal. */
  type IName<Value, Name extends keyof Value> = Name extends "location"
    ? Value extends { readonly location?: IAutoMovieCompilerLocation } ? never : Name
    : Name;

  /** Observe a branch-specific field without demanding the entire union. */
  type IKey<Value> = Value extends readonly unknown[]
    ? number
    : Value extends object ? IName<Value, keyof Value> : never;

  type IChild<Value, Name> = Value extends object
    ? Name extends keyof Value ? Value[Name] : never
    : never;

  interface IChildren<Value> {
    /**
     * Observe the requested key or its absence, including a missing branch
     * or a null parent. A present null or undefined retains its wrapper.
     * Reading a discriminator subscribes only to that field.
     */
    child<Name extends IKey<Value>>(name: Name): IProjection<IChild<Value, Name>> | undefined;
  }

  /** A projection bound to a declaration and the revision of this request. */
  export interface IMember<Node extends IAutoMovieDeclaration> extends IChildren<Node> {
    readonly id: string;
    /** Absent fields return undefined. A present undefined retains its wrapper. */
    field<Name extends IKey<Node>>(name: Name): IField<IChild<Node, Name>> | undefined;
  }

  /** Only reading value observes the full subtree. A numeric key observes one slot. */
  export interface IProjection<Value> extends IField<Value>, IChildren<Value> {
    /** Refuse duplicate ids. A missing id remains a tracked negative dependency. */
    named(id: Value extends readonly { id: string }[] ? string : never):
      Value extends readonly (infer Element)[] ? IProjection<Element> | undefined : never;
  }

  export interface IField<Value> {
    readonly value: IData<Value>;
  }
}
