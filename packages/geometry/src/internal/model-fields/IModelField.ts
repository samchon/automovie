import type { ModelFieldText } from "./ModelFieldText";
import type { ModelFieldUnit } from "./ModelFieldUnit";

/**
 * What each kind of value means at one place of a declaration, as the walks over
 * a declaration read it. `ModelField` is the same record held to a type, so a
 * table that lacks a field of its type does not compile.
 */
export interface IModelField {
  /** Unit of a number, which an expression may stand for. */
  readonly number?: ModelFieldUnit | undefined;

  /** What a text is; absent where only fixed words may stand. */
  readonly text?: ModelFieldText | undefined;

  /** Each item of a list. */
  readonly list?: IModelField.Reference | undefined;

  /** The first item of a list, where it differs from the others. */
  readonly head?: IModelField.Reference | undefined;

  /** The fields of a record. */
  readonly fields?: IModelField.Fields | undefined;

  /** The fields of a record by its `type`. */
  readonly types?: Readonly<Record<string, IModelField.Fields>> | undefined;

  /** Each value of a record whose keys are free. */
  readonly entries?: IModelField.Reference | undefined;

  /**
   * `whole`: a record that is taken as it stands, such as a mesh or a nested
   * declaration, whose names and dimensions are its own. `plain`: a record
   * whose numbers may be expressions but whose names and units belong to
   * another contract.
   */
  readonly record?: "whole" | "plain" | undefined;

  /** A record of numbers that is refused as one when any of them is not finite. */
  readonly together?: true | undefined;
}
export namespace IModelField {
  /** A place, or the function that gives it where a declaration holds its own kind. */
  export type Reference = IModelField | (() => IModelField);

  /** The places of a record by the names of its fields. */
  export type Fields = Readonly<Record<string, Reference>>;
}
