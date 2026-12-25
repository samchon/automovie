import type {
  IAutoMovieColor,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IChannelField } from "./IChannelField";

/**
 * What each field of `T` is to an animation.
 *
 * It has a row for every field, so a field added to the record does not compile until
 * the table says whether it may change while it plays. A key that `T` lacks may name a
 * value that lies deeper.
 */
export type ChannelFields<T> = {
  readonly [Key in keyof T]-?: Row<NonNullable<T[Key]>>;
} & IChannelField.Fields;

type Row<Value> = IChannelField.IHeld | Kind<Value>;

type Kind<Value> = Value extends number
  ? IChannelField.IValue<"number">
  : Value extends boolean
    ? IChannelField.IValue<"flag">
    : Value extends string | readonly unknown[]
      ? never
      : Value extends IAutoMovieQuaternion
        ? IChannelField.IValue<"rotation">
        : Value extends IAutoMovieVector3
          ? IChannelField.IValue<"vector">
          : Value extends IAutoMovieColor
            ? IChannelField.IValue<"color">
            : IChannelField.IRecord<ChannelFields<Value>>;
