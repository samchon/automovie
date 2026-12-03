import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineMotionKeyChannelRotation } from "./IAutoMovieEngineMotionKeyChannelRotation";
import type { IAutoMovieEngineMotionKeyChannelScalar } from "./IAutoMovieEngineMotionKeyChannelScalar";
import type { IAutoMovieEngineMotionKeyChannelVector } from "./IAutoMovieEngineMotionKeyChannelVector";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareMotionKeyClock } from "./internal/prepareMotionKeyClock";
import { prepareMotionKeyRotation } from "./internal/prepareMotionKeyRotation";
import { prepareMotionKeySegments } from "./internal/prepareMotionKeySegments";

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
    readonly times: readonly number[];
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
    readonly channel: number;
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
    readonly times: readonly number[];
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
    const clock = prepareMotionKeyClock(
      props.times,
      (i: number): string => `times[${i}]`,
      "times.length",
      props.channels.length > 0,
    );
    if (!clock.success) return clock;
    const estimatePeak: boolean = props.peak ?? true;
    const channels: Compiled[] = [];
    for (const [i, channel] of props.channels.entries()) {
      const prefix: string = `channels[${i}]`;
      const expected: number = clock.value.times.length;
      for (const field of ["values", "interpolation"] as const) {
        const value: number = channel[field].length;
        if (value !== expected)
          return {
            success: false,
            type: "count",
            value,
            axis: `${prefix}.${field}.length`,
            feasible: {
              type: "range",
              minimum: expected,
              maximum: expected,
              unit: "keys",
            },
            fix: "Supply one entry per key second.",
          };
      }
      const paths: prepareMotionKeySegments.IMotionKeySourcePaths = {
        value: (k: number): string => `${prefix}.values[${k}]`,
        interpolation: (k: number): string => `${prefix}.interpolation[${k}]`,
      };
      const compiled: Compiled | IAutoMovieEngineRefusal<Curve.RefusalKind> =
        channel.type === "scalar"
          ? prepareMotionKeySegments.prepareMotionKeyScalar(
              clock.value,
              channel,
              paths,
              estimatePeak,
            )
          : channel.type === "vector"
            ? prepareMotionKeySegments.prepareMotionKeyVector(
                clock.value,
                channel,
                paths,
                estimatePeak,
              )
            : prepareMotionKeyRotation(clock.value, channel, paths);
      if ("success" in compiled) return compiled;
      channels.push(compiled);
    }
    const { times, locate }: prepareMotionKeyClock.IMotionKeyClock = clock.value;
    const prepared: IPrepared<Channels> = {
      times,
      channels: Object.freeze(
        channels.map((channel: Compiled): IPreparedChannel => channel.prepared),
      ) as IPrepared<Channels>["channels"],
      prepareRead: <const Selections extends readonly IReadSelection[]>(
        selections: Selections,
      ):
        | IAutoMovieMotionPreparationSuccess<
            (t: number) => IReadResult<Channels, Selections>
          >
        | IAutoMovieEngineRefusal<"channel"> => {
        const read = bind(locate, channels, selections);
        if (!read.success) return read;
        return {
          success: true,
          value: read.value as (t: number) => IReadResult<Channels, Selections>,
        };
      },
    };
    return { success: true, value: Object.freeze(prepared) };
  }

  interface IReadValues<Channel extends IPreparedChannel> {
    readonly value: ReturnType<Channel["at"]>;
    readonly rate: ReturnType<Channel["rate"]>;
    readonly incomingRate: ReturnType<Channel["rateBefore"]>;
    readonly sample: ReturnType<Channel["sample"]>;
  }

  type Compiled =
    | prepareMotionKeySegments.ICompiledMotionKeyChannel<number, number, Curve.IPrepared>
    | prepareMotionKeySegments.ICompiledMotionKeyChannel<
        IAutoMovieVector3,
        IAutoMovieVector3,
        Curve.IPreparedVector
      >
    | prepareMotionKeySegments.ICompiledMotionKeyChannel<
        IAutoMovieQuaternion,
        IAutoMovieVector3 | undefined,
        Curve.IPreparedRotation
      >;
  type Value = number | IAutoMovieVector3 | IAutoMovieQuaternion;
  type Rate = number | IAutoMovieVector3 | undefined;

  interface IChannelDemand {
    readonly reader: Compiled;
    value: boolean;
    outgoing: boolean;
    incoming: boolean;
  }

  interface IBoundSlot {
    readonly index: number;
    readonly demand: ReadDemand;
  }

  interface IMeasures {
    readonly value: Value | undefined;
    readonly outgoing: Rate;
    readonly incoming: Rate;
  }

  function bind(
    locate: prepareMotionKeyClock.IMotionKeyClock["locate"],
    channels: readonly Compiled[],
    selections: readonly IReadSelection[],
  ):
    | IAutoMovieMotionPreparationSuccess<(t: number) => readonly unknown[]>
    | IAutoMovieEngineRefusal<"channel"> {
    if (selections.length === 0)
      return { success: true, value: (): readonly unknown[] => [] };
    const indexByChannel: number[] = new Array<number>(channels.length).fill(
      -1,
    );
    const plan: IChannelDemand[] = [];
    const slots: IBoundSlot[] = [];
    for (const [i, { channel, demand }] of selections.entries()) {
      if (
        !Number.isInteger(channel) ||
        channel < 0 ||
        channel >= channels.length
      )
        return {
          success: false,
          type: "channel",
          axis: `selections[${i}].channel`,
          value: channel,
          feasible:
            channels.length === 0
              ? null
              : {
                  type: "range",
                  minimum: 0,
                  maximum: channels.length - 1,
                  unit: "channel index",
                },
          fix: "Select an available channel by its zero-based integer index.",
        };
      let index: number = indexByChannel[channel]!;
      if (index < 0) {
        index = plan.length;
        indexByChannel[channel] = index;
        plan.push({
          reader: channels[channel]!,
          value: false,
          outgoing: false,
          incoming: false,
        });
      }
      const row: IChannelDemand = plan[index]!;
      row.value ||= demand === "value" || demand === "sample";
      row.outgoing ||= demand === "rate" || demand === "sample";
      row.incoming ||= demand === "incomingRate";
      slots.push({ index, demand });
    }
    return {
      success: true,
      value: (t: number): readonly unknown[] => {
        const at: prepareMotionKeyClock.IMotionKeyLocation = locate(t);
        const reads: IMeasures[] = plan.map(
          (entry: IChannelDemand): IMeasures => {
            const shared: boolean = at.type !== "key";
            const outgoing: Rate =
              entry.outgoing || (entry.incoming && shared)
                ? entry.reader.rate(at, false)
                : undefined;
            return {
              value: entry.value ? entry.reader.value(at) : undefined,
              outgoing,
              incoming: entry.incoming
                ? shared
                  ? outgoing
                  : entry.reader.rate(at, true)
                : undefined,
            };
          },
        );
        return slots.map(({ index, demand }: IBoundSlot): unknown => {
          const row: IMeasures = reads[index]!;
          switch (demand) {
            case "value":
              return row.value;
            case "rate":
              return row.outgoing;
            case "incomingRate":
              return row.incoming;
            case "sample":
              return { value: row.value, rate: row.outgoing };
          }
        });
      },
    };
  }
}
