/**
 * What a record compared by identity holds: a record that only refers to an
 * object nothing of which is declared, such as a compiled model it supplies.
 */
export interface IModelValueHeld {
  /** The object the record is equal by: records holding one object are equal. */
  readonly self: object;

  /** A label every record holding `self` shares, which the hash folds. */
  readonly label: string;
}
export namespace IModelValueHeld {
  /** Reads what a plain record holds, or `undefined` when it is compared by its fields. */
  export type Reader = (
    record: Readonly<Record<string, unknown>>,
  ) => IModelValueHeld | undefined;
}
