import type { IAutoMovieResult } from "../errors";
import type { IChild, IChildren, IKey, IName } from "../internal/projection";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";
import type { IAutoMovieCompilerRequest } from "./IAutoMovieCompilerRequest";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Request-local access to projections of one forest.
 *
 * Track successful and missing reads in their original order. Salsa 72657530fc98, src/input.rs
 * lines 228–242 and src/active_query.rs lines 107–162.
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

  /** Make external observations request-local, even without an intervening edit. */
  untracked(): void;

  /** Record a non-memoized service invocation without changing the query key. */
  service<Input, Output>(
    name: string,
    fn: (input: Input) => Output,
    input: Input,
  ): Output;

  /** Time a named stage through the session's observer without changing the query key. */
  observe?<T>(name: string, operation: () => T): T;

  /** Intern an immutable object under its stable digest so composite query keys hash it in O(1). */
  intern?<T extends object>(key: string, value: T): T;

  /**
   * Pre-populate a registered content-keyed query memo with a result derived from
   * the current query's tracked reads so multi-output queries publish independently
   * backdated child memos.
   */
  specify?<Key, Value, Kind extends string>(
    name: string,
    input: Key,
    result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>,
  ): void;

  /** Re-entrant read-only access to sibling compiler families on the same request snapshot. */
  readonly request?: IAutoMovieCompilerRequest;
}

export namespace IAutoMovieCompilerQueryContext {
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
            readonly [Name in keyof Value as IName<Value, Name>]: IAutoMovieCompilerQueryContext.IData<Value[Name]>;
          }
        : Value;

  /** A projection bound to a declaration and the revision of this request. */
  export interface IMember<
    Node extends IAutoMovieDeclaration,
  > extends IChildren<Node> {
    readonly id: string;
    /** Absent fields return undefined. A present undefined retains its wrapper. */
    field<Name extends IKey<Node>>(
      name: Name
    ): IAutoMovieCompilerQueryContext.IField<IChild<Node, Name>> | undefined;
    /** Canonical SHA-256 digest over all declared fields of this member. */
    digest?(): string;
  }

  /** Only reading value observes the full subtree. A numeric key observes one slot. */
  export interface IProjection<Value> extends IAutoMovieCompilerQueryContext.IField<Value>, IChildren<Value> {
    /** Refuse duplicate ids. A missing id remains a tracked negative dependency. */
    named(id: Value extends readonly Readonly<Record<"id", string>>[] ? string : never):
      Value extends readonly (infer Element)[] ? IAutoMovieCompilerQueryContext.IProjection<Element> | undefined : never;
  }

  export interface IField<Value> {
    readonly value: IAutoMovieCompilerQueryContext.IData<Value>;
  }
}
