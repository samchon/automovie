import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import {
  prepare as prepareImplementation,
  type IReadValues,
} from "../internal/keyframes/prepareMotionKeyChannels";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";
import type {
  IAutoMovieEngineMotionKeyChannelRotation,
} from "./IAutoMovieEngineMotionKeyChannelRotation";
import type {
  IAutoMovieEngineMotionKeyChannelScalar,
} from "./IAutoMovieEngineMotionKeyChannelScalar";
import type {
  IAutoMovieEngineMotionKeyChannelVector,
} from "./IAutoMovieEngineMotionKeyChannelVector";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** Prepare aligned scalar, vector and rotation channels on one clock. */
export namespace AutoMovieEngineMotionKeyChannels {
  /** One aligned channel, by value kind. */
  export type IChannel =
    | IAutoMovieEngineMotionKeyChannelScalar
    | IAutoMovieEngineMotionKeyChannelVector
    | IAutoMovieEngineMotionKeyChannelRotation;

  /**
   * Shared key seconds and the channels on them.
   *
   * `peak` defaults to true. With `peak: false`, scalar and vector `peak()`
   * reads return `undefined`. Admission, segment bounds and rotation peaks
   * use their usual rules.
   */
  export interface IProps<
    Channels extends readonly IChannel[] = readonly IChannel[],
  >
    extends Curve.IPeakOptions {
    /** The key seconds every channel shares. */
    readonly times: readonly number[];

    /** The channels, each with one value per key second. */
    readonly channels: Channels;
  }

  /** The prepared reader for the channel's value kind. */
  export type IPreparedChannel<Channel extends IChannel = IChannel> =
    Channel extends IAutoMovieEngineMotionKeyChannelScalar
      ? Curve.IPrepared
      : Channel extends IAutoMovieEngineMotionKeyChannelVector
        ? Curve.IPreparedVector
        : Curve.IPreparedRotation;

  /** A value, a one-sided rate, or both value and outgoing rate. */
  export type ReadDemand = "value" | "rate" | "incomingRate" | "sample";

  /** Bind one channel index and the measure it contributes. */
  export interface IReadSelection {
    /** The channel's index in `channels`. */
    readonly channel: number;

    /** The measure read from the channel. */
    readonly demand: ReadDemand;
  }

  /** Read results in selection order with each slot's own value and rate types. */
  export type IReadResult<
    Channels extends readonly IChannel[],
    Selections extends readonly IReadSelection[],
  > = {
    readonly [Slot in keyof Selections]: IReadValues<
      IPreparedChannel<Channels[Selections[Slot]["channel"]]>
    >[Selections[Slot]["demand"]];
  };

  /** Channel proofs, individual reads, and a binder for shared reads. */
  export interface IPrepared<
    Channels extends readonly IChannel[] = readonly IChannel[],
  > {
    /** The shared key seconds. */
    readonly times: readonly number[];

    /** Each channel's prepared reader, in input order. */
    readonly channels: {
      readonly [Slot in keyof Channels]: IPreparedChannel<Channels[Slot]>;
    };

    /** Bind fixed selections before sampling the clock. */
    prepareRead<const Selections extends readonly IReadSelection[]>(
      selections: Selections,
    ):
      | IAutoMovieMotionPreparationSuccess<
          (t: number) => IReadResult<Channels, Selections>
        >
      | IAutoMovieEngineRefusal<"channel">;
  }

  /** A curve refusal or a channel whose arrays differ from the clock length. */
  export type RefusalKind = Curve.RefusalKind | "count";

  /** Prepare the shared clock and each channel's fixed coefficients and proofs. */
  export function prepare<const Channels extends readonly IChannel[]>(
    props: IProps<Channels>,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared<Channels>>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareImplementation<Channels>(props);
  }
}
