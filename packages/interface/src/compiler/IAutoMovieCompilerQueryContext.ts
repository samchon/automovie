import type { IAutoMovieCompilerLocation } from "./IAutoMovieCompilerLocation";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieCompilerRequest } from "./IAutoMovieCompilerRequest";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Request-local access to projections of one forest.
 *
 * Track successful and missing reads in their original order.
 */
export interface IAutoMovieCompilerQueryContext {
  /** SHA-256 of projected data as sha256: followed by 64 lowercase hexadecimal digits. */
  digest(value: unknown): string;

  /** Canonical encoded size of projected data in bytes. */
  size(value: unknown): number;

  /** One exact scope, root if omitted. Lexical search records each nearer miss. */
  member<Type extends IAutoMovieDeclaration["type"]>(
    type: Type,
    id: string,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>> | undefined;

  /** Track membership and order independently of each member's fields. */
  index<Type extends IAutoMovieDeclaration["type"]>(
    type: Type,
    scope?: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[];

  /** Record a non-memoized service invocation without changing the query key. */
  service<Input, Output>(
    name: string,
    fn: (input: Input) => Output,
    input: Input,
  ): Output;

  /** Time a named stage through the session's observer without changing the query key. */
  observe?<T>(name: string, operation: () => T): T;

  /**
   * Run a named stage, or give back what the host kept for the same input, without
   * changing the query key. The input is plain data that holds everything beside the
   * stage's own code that decides the answer. Absent where the host keeps none, and
   * in a session with providers of its own, whose code a kept answer cannot see.
   */
  keep?<Input, Output>(stage: string, run: (input: Input) => Output, input: Input): Output;

  /** Observe work in this frame without reading the entry or adding a query dependency. */
  readonly work?: IAutoMovieCompilerRequest["work"];

  /** Re-entrant read-only access to sibling compiler families on the same request snapshot. */
  readonly request?: IAutoMovieCompilerRequest;
}

export namespace IAutoMovieCompilerQueryContext {
  /** Only source positions are metadata. Keep ordinary location fields. */
  export type IName<Value, Name extends keyof Value> = Name extends "location"
    ? Value extends Partial<Record<"location", IAutoMovieCompilerLocation>>
      ? never
      : Name
    : Name;

  /** Observe branch-specific keys without reading a whole union. */
  export type IKey<Value> = Value extends readonly unknown[]
    ? number | "length"
    : Value extends object
      ? IAutoMovieCompilerQueryContext.IName<Value, keyof Value>
      : never;

  /** Preserve the value of a present key across nullable branches. */
  export type IChild<Value, Name> = Value extends object
    ? Name extends keyof Value
      ? Value[Name]
      : never
    : never;

  /** Observe one key or its absence, including on a null parent. */
  export interface IChildren<Value> {
    /**
     * Read only the requested branch.
     *
     * A present null or undefined retains its projection. An absent field
     * returns undefined and remains a dependency.
     */
    child<Name extends IAutoMovieCompilerQueryContext.IKey<Value>>(
      name: Name,
    ):
      | IAutoMovieCompilerQueryContext.IProjection<
          IAutoMovieCompilerQueryContext.IChild<Value, Name>
        >
      | undefined;
  }

  /**
   * Project data without authored source positions, including inline nodes.
   *
   * Writable buffers are detached from input storage before crossing this boundary.
   */
  export type IData<Value> = Value extends
    | string | number | boolean | bigint | symbol | null | undefined
    | ArrayBufferView | ArrayBuffer
    ? Value
    : Value extends readonly unknown[]
      ? { readonly [Index in keyof Value]: IAutoMovieCompilerQueryContext.IData<Value[Index]> }
      : Value extends object
        ? {
            readonly [Name in keyof Value as IAutoMovieCompilerQueryContext.IName<Value, Name>]: IAutoMovieCompilerQueryContext.IData<Value[Name]>;
          }
        : Value;

  /** A projection bound to a declaration and the revision of this request. */
  export interface IMember<
    Node extends IAutoMovieDeclaration,
  > extends IAutoMovieCompilerQueryContext.IChildren<Node> {
    readonly id: string;
    /** Absent fields return undefined. A present undefined retains its wrapper. */
    field<Name extends IAutoMovieCompilerQueryContext.IKey<Node>>(
      name: Name,
    ):
      | IAutoMovieCompilerQueryContext.IField<
          IAutoMovieCompilerQueryContext.IChild<Node, Name>
        >
      | undefined;
    /** Canonical SHA-256 digest over all declared fields of this member. */
    digest?(): string;
  }

  /** Only reading value observes the full subtree. A numeric key observes one slot, and `length` observes the list extent including holes. */
  export interface IProjection<Value>
    extends
      IAutoMovieCompilerQueryContext.IField<Value>,
      IAutoMovieCompilerQueryContext.IChildren<Value> {
    /** The first row with the id owns it. A missing id remains a tracked negative dependency. */
    named(id: Value extends readonly Readonly<Record<"id", string>>[] ? string : never):
      Value extends readonly (infer Element)[] ? IAutoMovieCompilerQueryContext.IProjection<Element> | undefined : never;
  }

  export interface IField<Value> {
    readonly value: IAutoMovieCompilerQueryContext.IData<Value>;
  }
}
