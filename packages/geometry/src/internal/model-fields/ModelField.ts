import type { ModelFieldText } from "./ModelFieldText";
import type { ModelFieldUnit } from "./ModelFieldUnit";

/**
 * What each kind of value of `T` means where a declaration holds one.
 *
 * A number needs its unit, a free text what it names, a list its items and a
 * record every field it has, so that a field added to a declaration does not
 * compile until this table says what it is. A union of records takes the fields
 * of all its members in one table, or one table for each `type`. A place that
 * only takes fixed words or a flag needs nothing.
 */
export type ModelField<T> = ModelField.ISlots<T> | (() => ModelField.ISlots<T>);
export namespace ModelField {
  /** The places of a record, or of all records of a union. */
  export type Fields<T> = {
    readonly [K in Name<T> as [NonNullable<Member<T, K>>] extends [never]
      ? never
      : K]-?: ModelField<NonNullable<Member<T, K>>>;
  };

  /** A place that holds nothing but one record. */
  export interface IRecord<T> {
    readonly fields: Fields<T>;
  }

  /** A place that holds one record of a union told apart by `type`. */
  export interface IUnion<T extends { readonly type: string }> {
    readonly types: {
      readonly [K in T["type"]]: Fields<Extract<T, { readonly type: K }>>;
    };
  }

  export type ISlots<T> = ([Extract<T, number>] extends [never]
    ? { readonly number?: undefined }
    : { readonly number: ModelFieldUnit }) &
    ([Extract<T, string>] extends [never]
      ? { readonly text?: undefined }
      : string extends Extract<T, string>
        ? { readonly text: ModelFieldText }
        : { readonly text?: ModelFieldText }) &
    ([Extract<T, readonly unknown[]>] extends [never]
      ? { readonly list?: undefined; readonly head?: undefined }
      : {
          readonly list: ModelField<NonNullable<Extract<T, readonly unknown[]>[number]>>;
          readonly head?: ModelField<NonNullable<Extract<T, readonly unknown[]>[number]>>;
        }) &
    ([RecordOf<T>] extends [never]
      ? {
          readonly fields?: undefined;
          readonly types?: undefined;
          readonly entries?: undefined;
          readonly record?: undefined;
        }
      : Shape<RecordOf<T>>);

  type RecordOf<T> = Exclude<Extract<T, object>, readonly unknown[] | string>;
  type Name<T> = T extends unknown ? keyof T : never;
  type Member<T, K extends PropertyKey> = T extends unknown
    ? K extends keyof T
      ? T[K]
      : never
    : never;
  type Shape<T> =
    | { readonly record: "whole" | "plain" }
    | (string extends Name<T>
        ? { readonly entries: ModelField<NonNullable<Member<T, string>>> }
        :
            | (IRecord<T> & { readonly together?: true })
            | ([T] extends [{ readonly type: string }] ? IUnion<T> : never));
}
