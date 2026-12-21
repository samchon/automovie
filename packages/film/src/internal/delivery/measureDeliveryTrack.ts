import type { IAutoMovieExportError, IAutoMovieExportOutcome, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryTrackError } from "./deliveryTrackError";
import { measureDeliveryRetiming } from "./measureDeliveryRetiming";
import { trackResidual } from "./trackResidual";
import { verifyDeliveryObservations } from "./verifyDeliveryObservations";

export function measureDeliveryTrack(
  capture: IDeliveryCapture, slot: number, streams: readonly IAutoMovieFilmDeliveryPlan.IChannel[],
  outcomes: IAutoMovieExportOutcome[],
): IAutoMovieExportError | null {
  const channel: IAutoMovieExportSource.IChannel = capture.laws[slot]!;
  const { start } = capture;
  const source: string[] = [...capture.prefix, ...channel.source, channel.path];
  const sampled: boolean = channel.interpolation === "sampled";
  const metric: IDeliveryTrack["metric"] = capture.metrics[slot]!;
  if (capture.snapshot) {
    outcomes.push({ feature: "animation", source, status: "baked", destination: null,
      evidence: [{ type: "measured", metric, maximum: 0, bound: 0, witness: ["local-second", String(start)] }] });
    return null;
  }
  const width: number = capture.rows[0]![slot]!.length;
  const samples: Map<number, number[][]> = new Map();
  const observed: number[] = [];
  const ordered: readonly number[] = channel.times;
  const keys: Map<number, number[]> = new Map();
  const required: Set<number> = new Set(ordered);
  for (const [i, time] of capture.instants.entries()) {
    if (capture.segment.probes[i]!.side) continue;
    const tuple: Float64Array = capture.rows[i]![slot]!;
    if (required.has(time)) keys.set(time, Array.from(tuple));
    else if (!sampled) {
      observed.push(time);
      for (const v of tuple) observed.push(v);
    }
    if (sampled) samples.set(time, [Array.from(tuple)]);
  }
  if (keys.size !== required.size) return deliveryTrackError("interval", JSON.stringify(source), keys.size,
    "Every required key", "A capture lost an authored knot.", "Rebuild the capture.");
  const track: IDeliveryTrack = { channel, width, metric, keys,
    ...(observed.length ? { observations: Float64Array.from(observed), observed: observed.length } : {}) };
  const times: Float32Array = Float32Array.from(streams[0]!.times);
  const cubic: boolean = channel.interpolation === "CUBICSPLINE";
  const stride: number = cubic ? 3 * width : width;
  const data: Float32Array = new Float32Array(times.length * stride);
  let drift: number = 0;
  let shift: number = start;
  let maximum: number = 0;
  let witness: number = start;
  for (const [i, time] of ordered.entries()) {
    const change: number = Math.abs(times[i]! - (time - start));
    if (change > drift) {
      drift = change;
      shift = time;
    }
    const offset: number = i * stride;
    let cursor: number = offset;
    for (const stream of streams) {
      const row: readonly number[] = stream.values[i]!;
      data.set(row, cursor);
      cursor += row.length;
    }
    const first: number = offset + (cubic ? width : 0);
    const distance: number = trackResidual(channel.path, data.subarray(first, first + width), keys.get(time)!);
    // trackResidual returns Infinity sentinel on degenerate tuples or overflow.
    if (distance === Infinity) return deliveryTrackError("binding", JSON.stringify(source), time,
      "A finite distance", "The decoded key cannot be measured.", "Check the source and destination tuples.");
    if (distance > maximum) {
      maximum = distance;
      witness = time;
    }
  }
  if (drift > 0) {
    const failure: IAutoMovieExportError | null = measureDeliveryRetiming(track, start, ordered, times, data,
      (time: number) => samples.get(time)?.[0] ?? deliveryTrackError("interval", "probe", time, "A retained pose",
        "The encoded knot has no source observation.", "Rebuild the delivery plan."));
    if (failure) return failure;
    if ((track.residual ?? 0) > maximum) {
      maximum = track.residual!;
      witness = track.witness!;
    }
  }
  outcomes.push({ source, destination: null, feature: "timing", status: drift ? "approximated" : "preserved",
    evidence: [{ type: "measured", metric: "time-s", maximum: drift, bound: drift, witness: ["second", String(shift)] }] });
  const index: number = outcomes.length;
  outcomes.push({ source, destination: null, feature: "animation",
    status: sampled ? "baked" : maximum ? "approximated" : "preserved",
    evidence: [{ type: "measured", metric, maximum, bound: null,
      witness: [sampled ? "sampled-curve" : "declared-curve", channel.interpolation,
        "local-second", String(witness), "keys", String(ordered.length)] }] });
  return verifyDeliveryObservations(track, start, ordered, times, data, outcomes, index, samples, sampled ? 0 : -1);
}
