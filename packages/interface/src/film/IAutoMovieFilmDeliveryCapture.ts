import type { IAutoMovieExportError } from "../errors";
import type {
  AutoMovieExportMetric,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
} from "../export";
import type { IAutoMovieSceneDisplay } from "../scene";
import type { IAutoMovieFilmDeliveryPlan } from "./IAutoMovieFilmDeliveryPlan";

/**
 * What was observed of the animated channels of a generation.
 *
 * It holds the values that a writer packs and those it is measured against.
 * A channel that was left out is in no take, and a finding names it.
 */
export interface IAutoMovieFilmDeliveryCapture {
  /** One for each exported clip, or for each played shot in the order of the edit. */
  readonly takes: readonly IAutoMovieFilmDeliveryCapture.ITake[];
}

export namespace IAutoMovieFilmDeliveryCapture {
  /**
   * How two values of one property differ. `distance` is the length of the
   * difference, `turn` the angle between two orientations and `component` the
   * largest difference of one number.
   */
  export type Measure = "distance" | "turn" | "component";

  /** One span of a clip and its observations. */
  export interface ITake {
    /** Its probes are the instants of `rows`. */
    readonly segment: IAutoMovieFilmDeliveryPlan.ISegment;
    /** Leading part of the source address in each outcome of this take. */
    readonly prefix: readonly string[];
    /** Whether the take is one instant, which has values and no playback. */
    readonly snapshot: boolean;
    /** Clip second at encoded time zero. */
    readonly start: number;
    /** Clip second of each probe, in the order of `segment.probes`. */
    readonly instants: readonly number[];
    /** Observed values by probe, then by track. */
    readonly rows: readonly (readonly Float64Array[])[];
    /** Channels that were packed, in the order of the source. Empty for a take at rest. */
    readonly tracks: readonly IAutoMovieFilmDeliveryCapture.ITrack[];
  }

  /** One packed channel with the law it follows. */
  export interface ITrack {
    /** The source channel. Its times are the clip seconds of the keys that were written. */
    readonly law: Omit<IAutoMovieExportSource.IChannel, "derivative">;
    /** Quantity and unit of its error. */
    readonly metric: AutoMovieExportMetric;
    /** How its error is taken. */
    readonly measure: IAutoMovieFilmDeliveryCapture.Measure;
    /**
     * What the writer packed, before the numbers are rounded. A property that the
     * file holds in several places, such as the two angles of a spot, has one for each.
     *
     * @minItems 1
     */
    readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  }

  /** What a file format answers for each channel while it is observed. */
  export interface IWriter {
    /**
     * Prepare to read a channel for its destination. Null when the destination cannot
     * take it, and the channel is then left out with a finding.
     *
     * @returns A reader that turns an observed value into the tuple to write, or into
     *   null where the format has no number for it.
     */
    prepareTrack(
      props: IAutoMovieFilmDeliveryCapture.IPrepareProps,
    ): ((value: ArrayLike<number>) => Float64Array | null) | null;

    /** Lay out the keys of a channel that was prepared. */
    packTrack(
      props: IAutoMovieFilmDeliveryCapture.IPackProps,
    ): IAutoMovieFilmDeliveryCapture.Packing;
  }

  /** One channel and its destination. */
  export interface IChannelProps {
    readonly channel: IAutoMovieExportSource.IChannel;
    /** Destination of the channel, with its address in the delivery. */
    readonly binding: IAutoMovieFilmDeliveryPlan.IBinding;
    /**
     * Report what is wrong in a channel that is written all the same. The compiler
     * adds the address of the channel and reports an equal finding once.
     */
    readonly tell: (finding: IAutoMovieExportError) => void;
  }

  /** What the destination of a channel depends on. */
  export interface IPrepareProps extends IAutoMovieFilmDeliveryCapture.IChannelProps {
    /** Format and recipient of the file. */
    readonly target: IAutoMovieExportOptions.ITarget;
    /** Whether one instant is written, without playback. */
    readonly snapshot: boolean;
    /** Scene that holds the cameras and lights. Null when the subject has none. */
    readonly scene: IAutoMovieSceneDisplay | null;
    /** Width of the picture divided by its height. Null when the request states none. */
    readonly aspect: number | null;
  }

  /** The keys of one channel and how to read it. */
  export interface IPackProps extends IAutoMovieFilmDeliveryCapture.IChannelProps {
    /**
     * Clip seconds of the keys, ascending. The first is encoded time zero.
     *
     * @minItems 1
     */
    readonly keys: readonly number[];
    /** The prepared tuple at a clip second of `keys`. */
    readonly read: (second: number) => Float64Array;
    /**
     * Rate per second of a cubic channel on one side of a key. The first read of a side
     * costs one sample. A finding when the clip does not answer.
     */
    readonly rate: (
      second: number,
      side: "before" | "after",
    ) => ArrayLike<number> | IAutoMovieExportError;
    /**
     * Whether the edit states the length of the take apart from its keys. A last key
     * that only repeats the held value may then be left out.
     */
    readonly editorial: boolean;
  }

  /** What became of the keys of one channel. */
  export type Packing = IPacked | ILoss | IUnread;

  /** The channel is written. */
  export interface IPacked {
    readonly type: "packed";
    /** @minItems 1 */
    readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
    /** Clip seconds of the keys that were written, which are some of those given. */
    readonly keys: readonly number[];
  }

  /** The format cannot hold this channel. It is left out, and the others are written. */
  export interface ILoss {
    readonly type: "loss";
    readonly finding: IAutoMovieExportError;
  }

  /**
   * The clip did not answer a read. The capture ends where its samples, its revision
   * or a cancellation ends it. For any other cause the take is written at rest.
   */
  export interface IUnread {
    readonly type: "unread";
    /** The finding that the read answered with. */
    readonly finding: IAutoMovieExportError;
  }
}
