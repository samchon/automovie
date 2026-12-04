import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieEngineMotionKeyCurve as Curve,
} from "../../../motion/AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";
import {
  type IMotionKeyClock,
  type IMotionKeyLocation,
  prepareMotionKeyClock,
} from "../prepareMotionKeyClock";
import { prepareMotionKeyRotation } from "../prepareMotionKeyRotation";
import {
  type ICompiledMotionKeyChannel,
  type IMotionKeySourcePaths,
  prepareMotionKeyScalar,
  prepareMotionKeyVector,
} from "../prepareMotionKeySegments";
import type {
  AutoMovieEngineMotionKeyChannels,
} from "../../../motion/AutoMovieEngineMotionKeyChannels";

/** Prepare the shared clock and each channel's fixed coefficients and proofs. */
export function prepare<const Channels extends readonly AutoMovieEngineMotionKeyChannels.IChannel[]>(
  props: AutoMovieEngineMotionKeyChannels.IProps<Channels>,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionKeyChannels.IPrepared<Channels>>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionKeyChannels.RefusalKind> {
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
    const paths: IMotionKeySourcePaths = {
      value: (k: number): string => `${prefix}.values[${k}]`,
      interpolation: (k: number): string => `${prefix}.interpolation[${k}]`,
    };
    const compiled: Compiled | IAutoMovieEngineRefusal<Curve.RefusalKind> =
      channel.type === "scalar"
        ? prepareMotionKeyScalar(
            clock.value,
            channel,
            paths,
            estimatePeak,
          )
        : channel.type === "vector"
          ? prepareMotionKeyVector(
              clock.value,
              channel,
              paths,
              estimatePeak,
            )
          : prepareMotionKeyRotation(clock.value, channel, paths);
    if ("success" in compiled) return compiled;
    channels.push(compiled);
  }
  const { times, locate }: IMotionKeyClock = clock.value;
  const prepared: AutoMovieEngineMotionKeyChannels.IPrepared<Channels> = {
    times,
    channels: Object.freeze(
      channels.map((channel: Compiled): AutoMovieEngineMotionKeyChannels.IPreparedChannel => channel.prepared),
    ) as AutoMovieEngineMotionKeyChannels.IPrepared<Channels>["channels"],
    prepareRead: <const Selections extends readonly AutoMovieEngineMotionKeyChannels.IReadSelection[]>(
      selections: Selections,
    ):
      | IAutoMovieMotionPreparationSuccess<
          (t: number) => AutoMovieEngineMotionKeyChannels.IReadResult<Channels, Selections>
        >
      | IAutoMovieEngineRefusal<"channel"> => {
      const read = bind(locate, channels, selections);
      if (!read.success) return read;
      return {
        success: true,
        value: read.value as (t: number) => AutoMovieEngineMotionKeyChannels.IReadResult<Channels, Selections>,
      };
    },
  };
  return { success: true, value: Object.freeze(prepared) };
}

type Compiled =
  | ICompiledMotionKeyChannel<number, number, Curve.IPrepared>
  | ICompiledMotionKeyChannel<
      IAutoMovieVector3,
      IAutoMovieVector3,
      Curve.IPreparedVector
    >
  | ICompiledMotionKeyChannel<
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
  readonly demand: AutoMovieEngineMotionKeyChannels.ReadDemand;
}

interface IMeasures {
  readonly value: Value | undefined;
  readonly outgoing: Rate;
  readonly incoming: Rate;
}

function bind(
  locate: IMotionKeyClock["locate"],
  channels: readonly Compiled[],
  selections: readonly AutoMovieEngineMotionKeyChannels.IReadSelection[],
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
  // With one value per channel, the first-demand order is the output order.
  if (
    plan.length === slots.length &&
    slots.every(({ demand }: IBoundSlot): boolean => demand === "value")
  )
    return {
      success: true,
      value: (t: number): readonly Value[] => {
        const at: IMotionKeyLocation = locate(t);
        return plan.map(({ reader }: IChannelDemand): Value => reader.value(at));
      },
    };
  return {
    success: true,
    value: (t: number): readonly unknown[] => {
      const at: IMotionKeyLocation = locate(t);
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
