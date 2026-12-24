import type { IChannelField } from "./IChannelField";

/** The value that a channel moves in one record. */
export interface IChannelTarget {
  readonly type: "target";

  /** The last key of the address. */
  readonly key: string;

  /** The `id` of the last member on the way, or `null`. */
  readonly member: string | null;

  /** The way to the value, with the index of each member. */
  readonly path: readonly (string | number)[];

  /** What the value is. */
  readonly field: IChannelField.IValue;
}
