import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryTrackError } from "./deliveryTrackError";
import { measureDeliveryRetiming } from "./measureDeliveryRetiming";
import { trackResidual } from "./trackResidual";
import { verifyDeliveryObservations } from "./verifyDeliveryObservations";

/**
 * Compare the written streams of one channel with every observation of its
 * source. The outcomes hold what was measured, and the answer is a finding
 * when the source contradicts itself or a value cannot be compared.
 *
 * @param declared The same streams before they were rounded for the file.
 */
export function measureDeliveryTrack(
  capture: IDeliveryCapture, slot: number, streams: readonly IAutoMovieFilmDeliveryPlan.IChannel[],
  declared: readonly IAutoMovieFilmDeliveryPlan.IChannel[],
  outcomes: IAutoMovieExportOutcome[],
): IAutoMovieExportError | null {
  const channel: IAutoMovieExportSource.IChannel = capture.laws[slot]!;
  const { start } = capture;
  const source: string[] = [...capture.prefix, ...channel.source, channel.path];
  const sampled: boolean = channel.interpolation === "sampled";
  const metric: IDeliveryTrack["metric"] = capture.metrics[slot]!;
  if (capture.snapshot) {
    outcomes.push({
      feature: "animation",
      source,
      status: "baked",
      destination: null,
      evidence: [
        {
          type: "measured",
          metric,
          maximum: 0,
          bound: 0,
          witness: ["local-second", String(start)],
        },
      ],
    });
    return null;
  }
  const width: number = capture.rows[0]![slot]!.length;
  const samples: Map<number, number[][]> = new Map();
  const ordered: readonly number[] = channel.times;
  const keys: Map<number, number[]> = new Map();
  const required: Set<number> = new Set(ordered);
  const instants: readonly number[] = capture.instants;
  const observedBuffer: Float64Array | undefined = sampled
    ? undefined
    : new Float64Array(instants.length * (1 + width));
  let observedCount: number = 0;
  for (let i: number = 0; i < instants.length; ++i) {
    if (capture.segment.probes[i]!.side) continue;
    const time: number = instants[i]!;
    const tuple: Float64Array = capture.rows[i]![slot]!;
    const isRequired: boolean = required.has(time);
    let copied: number[] | undefined;
    if (isRequired || sampled) {
      copied = new Array<number>(tuple.length);
      for (let k: number = 0; k < tuple.length; ++k) copied[k] = tuple[k]!;
    }
    if (isRequired) keys.set(time, copied!);
    else if (observedBuffer !== undefined) {
      observedBuffer[observedCount++] = time;
      for (let k: number = 0; k < tuple.length; ++k)
        observedBuffer[observedCount++] = tuple[k]!;
    }
    if (sampled) samples.set(time, [copied!]);
  }
  if (keys.size !== required.size) return deliveryTrackError("interval", JSON.stringify(source), keys.size,
    "Every required key", "A capture lost an authored knot.", "Rebuild the capture.");
  const observations: Float64Array | undefined =
    observedBuffer !== undefined && observedCount > 0
      ? observedBuffer.subarray(0, observedCount)
      : undefined;
  const track: IDeliveryTrack = {
    channel,
    width,
    metric,
    keys,
    ...(observations ? { observations, observed: observedCount } : {}),
  };
  const rawTimes: readonly number[] = streams[0]!.times;
  const times: Float32Array = new Float32Array(rawTimes.length);
  for (let i: number = 0; i < rawTimes.length; ++i) times[i] = rawTimes[i]!;
  const cubic: boolean = channel.interpolation === "CUBICSPLINE";
  const stride: number = cubic ? 3 * width : width;
  const data: Float32Array = new Float32Array(times.length * stride);
  let drift: number = 0;
  let shift: number = start;
  let maximum: number = 0;
  let witness: number = start;
  for (let i: number = 0; i < ordered.length; ++i) {
    const time: number = ordered[i]!;
    const change: number = Math.abs(times[i]! - (time - start));
    if (change > drift) {
      drift = change;
      shift = time;
    }
    const offset: number = i * stride;
    let cursor: number = offset;
    for (let s: number = 0; s < streams.length; ++s) {
      const row: readonly number[] = streams[s]!.values[i]!;
      for (let k: number = 0; k < row.length; ++k) data[cursor++] = row[k]!;
    }
    const first: number = offset + (cubic ? width : 0);
    const distance: number = trackResidual(
      channel.path,
      data.subarray(first, first + width),
      keys.get(time)!,
    );
    // trackResidual returns Infinity sentinel on degenerate tuples or overflow.
    if (distance === Infinity) return deliveryTrackError("binding", JSON.stringify(source), time,
      "A finite distance", "The decoded key cannot be measured.", "Check the source and destination tuples.");
    if (distance > maximum) {
      maximum = distance;
      witness = time;
    }
  }
  // The knots of a line can be compared between two clocks. A step or a cubic
  // that moved is compared at the observations below.
  if (drift > 0 && (sampled || channel.interpolation === "LINEAR")) {
    const failure: IAutoMovieExportError | null = measureDeliveryRetiming(track, start, ordered, times, data,
      (time: number) => samples.get(time)?.[0] ?? deliveryTrackError("interval", "probe", time, "A retained pose",
        "The encoded knot has no source observation.", "Rebuild the delivery plan."));
    if (failure) return failure;
    if ((track.residual ?? 0) > maximum) {
      maximum = track.residual!;
      witness = track.witness!;
    }
  }
  outcomes.push({
    source,
    destination: null,
    feature: "timing",
    status: drift ? "approximated" : "preserved",
    evidence: [
      {
        type: "measured",
        metric: "time-s",
        maximum: drift,
        bound: drift,
        witness: ["second", String(shift)],
      },
    ],
  });
  const index: number = outcomes.length;
  outcomes.push({
    source,
    destination: null,
    feature: "animation",
    status: sampled ? "baked" : maximum ? "approximated" : "preserved",
    evidence: [
      {
        type: "measured",
        metric,
        maximum,
        bound: null,
        witness: [
          sampled ? "sampled-curve" : "declared-curve",
          channel.interpolation,
          "local-second",
          String(witness),
          "keys",
          String(ordered.length),
        ],
      },
    ],
  });
  return verifyDeliveryObservations(
    track,
    start,
    ordered,
    times,
    data,
    outcomes,
    index,
    samples,
    sampled ? 0 : -1,
    cubic ? declared[0]! : null,
  );
}
