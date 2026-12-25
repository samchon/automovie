import type {
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryLoss } from "./IDeliveryLoss";
import type { IDeliveryObserver } from "./IDeliveryObserver";
import type { IDeliverySpan } from "./IDeliverySpan";
import type { IDeliveryTarget } from "./IDeliveryTarget";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { packDeliveryTrack } from "./packDeliveryTrack";
import { refineDelivery } from "./refineDelivery";
import { trackResidual } from "./trackResidual";

/**
 * Capture and pack the given channels of one span. The answer is a loss when
 * one of them, or the clip, has no value to write.
 *
 * @reference [glTF](https://github.com/KhronosGroup/glTF): animation sampler key rules
 * @reference [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator): animation channel validation
 */
export function captureDeliveryTracks(
  span: IDeliverySpan,
  targets: readonly IDeliveryTarget[],
  options: Omit<IAutoMovieExportOptions, "revision">,
  spatial: boolean,
  source: IDeliveryObserver,
): IDeliveryCapture | IDeliveryLoss {
  const { clip, entryId, output, origin, localStart, localEnd } = span;
  const probes: IAutoMovieFilmDeliveryPlan.IProbe[] = [];
  const rows: Float64Array[][] = [];
  const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
  const instants: number[] = [];
  const laws: IAutoMovieExportSource.IChannel[] = [];
  const paths: string[][] = targets.map(({ path }): string[] => path);
  const snapshot: boolean = localStart === localEnd;
  let bytes: number = 0;
  function result(): IDeliveryCapture {
    return {
      segment: { entryId, output, source: span.source, origin, probes },
      channels,
      rows,
      bytes,
      samples: 0,
      metrics: targets.map(({ metric }) => metric),
      instants,
      laws,
      snapshot,
      start: localStart,
      prefix: span.source
        ? ["shot", entryId, "clip", snapshot && clip ? clip.id : "take"]
        : ["clip", entryId],
    };
  }
  if (!clip || !targets.length) return result();

  const cuts: Set<number> = new Set([localStart, localEnd]);
  const knots: Set<number>[] = [];
  const active: IDeliveryTrack[] = [];
  for (const { channel, metric, path } of targets) {
    const track: IDeliveryTrack = {
      channel,
      metric,
      keys: new Map(),
      width: 0,
    };
    if (!snapshot && channel.interpolation === "sampled") {
      const limit: number | undefined = options.budgets.find((item): boolean =>
        item.feature === "animation" && item.metric === metric)?.maximum;
      if (limit !== undefined && limit >= 0) track.tolerance = limit;
      else {
        track.tolerance = DELIVERY_PROPERTIES[channel.path].tolerance;
        source.tell(
          `A sampled channel has no error budget. It is written within ${track.tolerance} of ${metric}.`,
          path,
          "loss",
          metric,
        );
      }
    }
    const own: Set<number> = new Set();
    let previous: number = -Infinity;
    for (const time of channel.times) {
      if (!(time > previous && time >= 0 && time <= clip.duration)) {
        source.tell(
          "A source key is out of order or outside its clip. The key is left out.",
          path,
          "interval",
          time,
        );
        continue;
      }
      previous = time;
      own.add(time);
      if (time > localStart && time < localEnd) cuts.add(time);
    }
    knots.push(own);
    active.push(track);
  }

  const times: number[] = [...cuts].sort(
    (a: number, b: number): number => a - b,
  );
  const observations: Map<number, readonly Float64Array[]> = new Map();
  let loss: IDeliveryLoss | null = null as IDeliveryLoss | null;
  function sample(
    t: number,
    side: "at" | "before" | "after" = "at",
  ): readonly Float64Array[] | null {
    const present: readonly Float64Array[] | undefined = observations.get(t);
    if (side === "at" && present) return present;
    const values: ReturnType<IDeliveryObserver["observe"]> = source.observe(
      t,
      side,
    );
    if ("domain" in values) {
      loss = { target: null, problem: [values, [entryId]] };
      return null;
    }
    const row: Float64Array[] = [];
    for (const [i, target] of targets.entries()) {
      const tuple: Float64Array | null = values[target.slot]!;
      if (!tuple || (rows.length && tuple.length !== rows[0]![i]!.length)) {
        loss =
          { target, problem: ["The source has no value that can be written here. The channel is left out.", target.path, "binding", t] };
        return null;
      }
      bytes += tuple.byteLength;
      row.push(tuple);
    }
    if (side === "at") observations.set(t, row);
    probes.push({
      second: t === localEnd ? output[1] : origin + (t - localStart),
      channels: paths,
      ...(side === "at" ? {} : { side: side === "before" ? "left" : "right" }),
    });
    rows.push(row);
    instants.push(t);
    return row;
  }

  let previous: readonly Float64Array[] | undefined;
  for (const t of times) {
    const actual: readonly Float64Array[] | null = sample(t);
    if (!actual) return loss!;
    for (const side of ["before", "after"] as const) {
      if (t === (side === "before" ? localStart : localEnd)) continue;
      const limit: readonly Float64Array[] | null = sample(t, side);
      if (!limit) return loss!;
      for (const [i, { channel, path }] of targets.entries()) {
        const reference: readonly Float64Array[] = side === "before" && channel.interpolation === "STEP"
          ? previous!
          : actual;
        if (trackResidual(channel.path, limit[i]!, reference[i]!) !== 0)
          source.tell("One-sided limits contradict the channel law. The declared law is written.", path, "interval", t);
      }
    }
    for (const [i, { channel, path }] of targets.entries()) {
      const tuple: Float64Array = actual[i]!;
      if (t === localStart) active[i] = { ...active[i]!, width: tuple.length };
      if (t === localStart || t === localEnd || knots[i]!.has(t))
        active[i]!.keys.set(t, Array.from(tuple));
      else if (
        channel.interpolation === "STEP" &&
        trackResidual(channel.path, tuple, previous![i]!) !== 0
      )
        source.tell("An undeclared step was observed. The declared steps are written.", path, "binding", t);
    }
    previous = actual;
  }
  if (spatial)
    for (let i: number = 1; i < times.length; ++i)
      if (!sample(times[i - 1]! + (times[i]! - times[i - 1]!) / 2))
        return loss!;
  if (!refineDelivery(entryId, localStart, active, times, sample, (
    error: IAutoMovieExportError,
  ): void =>
    source.tell(error, [error.path]))) return loss!;

  for (const [i, target] of targets.entries()) {
    const { channel } = target;
    const keys: number[] = [...active[i]!.keys.keys()].sort(
      (a: number, b: number): number => a - b,
    );
    const packed: ReturnType<typeof packDeliveryTrack> = packDeliveryTrack(
      target,
      keys,
      (time: number): Float64Array => observations.get(time)![i]!,
      source,
      span.source !== null,
    );
    if ("problem" in packed) return packed;
    for (const written of packed.channels) {
      channels.push(written);
      for (const value of written.values)
        bytes +=
        (1 +
        value.length) * Float64Array.BYTES_PER_ELEMENT;
    }
    laws.push({
      path: channel.path,
      source: [...channel.source],
      interpolation: channel.interpolation,
      times: packed.keys,
    });
    if (channel.interpolation !== "sampled") continue;
    for (const time of packed.keys) {
      const displaced: number = localStart + Math.fround(time - localStart);
      if (
        displaced > localStart &&
        displaced < localEnd &&
        displaced !== time &&
        !sample(displaced)
      )
        return loss!;
    }
  }
  return result();
}
