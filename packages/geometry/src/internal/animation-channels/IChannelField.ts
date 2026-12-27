import type { IAutoMovieLightChannelBounds } from "@automovie/interface";

/** What a key of an address leads to in a record, as an animation reads it. */
export type IChannelField =
  | IChannelField.IValue
  | IChannelField.IHeld
  | IChannelField.IRecord
  | IChannelField.IVariants
  | IChannelField.IMembers;
export namespace IChannelField {
  /** A value that may change while the record plays. */
  export interface IValue<
    Value extends "number" | "flag" | "vector" | "color" | "rotation" =
      "number" | "flag" | "vector" | "color" | "rotation",
  > {
    readonly type: "value";

    /** What it is. A flag changes in steps, and a rotation turns by the shortest way. */
    readonly value: Value;

    /** Unit of each of its numbers, or empty for a ratio. */
    readonly unit: string;

    /** Range of each of its numbers. */
    readonly bounds: IAutoMovieLightChannelBounds;

    /** Where the record holds it, if not under the key itself. */
    readonly at?: readonly string[];
  }

  /** A field that stays as it is while the record plays. */
  export interface IHeld {
    readonly type: "held";

    /** What it is, with its article, such as `a name`. */
    readonly kind: string;
  }

  /** A record with fields of its own. */
  export interface IRecord<Rows extends Fields = Fields> {
    readonly type: "record";
    readonly fields: Rows;
  }

  /** A record whose `type` decides its fields. */
  export interface IVariants {
    readonly type: "variants";
    readonly variants: Readonly<Record<string, Fields>>;
  }

  /** A list whose members are addressed by their `id`. */
  export interface IMembers {
    readonly type: "members";
    readonly item: IRecord | IVariants;
  }

  /** The fields of a record by their keys. */
  export type Fields = { readonly [key: string]: IChannelField };
}
