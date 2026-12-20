import type {
  AutoMovieExportMetric, IAutoMovieExportError, IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliverySpan } from "./IDeliverySpan";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryFailure } from "./deliveryFailure";
import { packDeliveryTrack } from "./packDeliveryTrack";
import { prepareDeliveryTrack } from "./prepareDeliveryTrack";
import { refineDelivery } from "./refineDelivery";
import { trackResidual } from "./trackResidual";

// glTF f6925ecaa292 Specification.adoc:3158–3168,3223–3233 and
// glTF-Validator 40a561dad1bf animation.dart:235–262.
export function captureDelivery(
  span: IDeliverySpan,
  bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[],
  remaining: number,
  budget: number,
  options: Omit<IAutoMovieExportOptions, "revision">,
): IFilmResult<IDeliveryCapture> {
  const { clip, entryId, output, source, origin, localStart, localEnd } = span;
  const probes: IAutoMovieFilmDeliveryPlan.IProbe[] = [];
  const rows: Float64Array[][] = [];
  const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
  const segment: IAutoMovieFilmDeliveryPlan.ISegment = { entryId, output, source, origin, probes };
  const snapshot: boolean = localStart === localEnd;
  const prefix: string[] = source ? ["shot", entryId, "clip", snapshot && clip ? clip.id : "take"] : ["clip", entryId];
  const sampled: number[] = [];
  const metrics: AutoMovieExportMetric[] = [];
  const instants: number[] = [];
  const laws: IAutoMovieExportSource.IChannel[] = [];
  let samples: number = 0;
  let bytes: number = 0;
  function result(): IFilmResult<IDeliveryCapture> {
    return { success: true, value: { segment, channels, rows, bytes, samples, metrics, prefix, snapshot,
      start: localStart, instants, laws } };
  }
  if (!clip) return bindings.length ? deliveryFailure("Static span has animation targets.") : result();
  const tracks: readonly IAutoMovieExportSource.IChannel[] | undefined = clip.channels;
  if (!tracks?.length || !clip.sample || tracks.length !== bindings.length)
    return deliveryFailure("A composed evaluation or channel binding is missing.");
  const cuts: Set<number> = new Set([localStart, localEnd]);
  const destinations: Set<string> = new Set();
  const paths: string[][] = [];
  const readers: NonNullable<ReturnType<typeof prepareDeliveryTrack>>[] = [];
  const active: IDeliveryTrack[] = [];
  for (const [i, track] of tracks.entries()) {
    const binding: IAutoMovieFilmDeliveryPlan.IBinding = bindings[i]!;
    const path: string[] = [entryId, ...track.source, track.path];
    if (binding.entryId !== entryId || path.length !== binding.path.length ||
      path.some((part: string, j: number): boolean => part !== binding.path[j]) ||
      (binding.type === "node" ? (binding.property !== track.path || !Number.isSafeInteger(binding.node) || binding.node < 0) :
        !binding.pointer.startsWith("/"))) return deliveryFailure("Unmatched channel destination.", ["bindings", i]);
    const address: string = binding.type === "node" ? "/nodes/" + binding.node + "/" + binding.property : binding.pointer;
    if (destinations.has(address)) return deliveryFailure("Multiple channels animate the same property.", ["bindings", i]);
    destinations.add(address);
    paths.push(path);
    const reader: ReturnType<typeof prepareDeliveryTrack> = prepareDeliveryTrack(span, track, binding, options.target);
    if (!reader) return deliveryFailure("Unsupported property binding or interpolation.", ["bindings", i]);
    readers.push(reader);
    metrics.push(reader.metric);
    const selection: IDeliveryTrack = { channel: track, metric: reader.metric, keys: new Map(), width: 0 };
    if (!snapshot && track.interpolation === "sampled") {
      const limit: IAutoMovieExportOptions.IBudget | undefined = options.budgets.find((item): boolean =>
        item.feature === "animation" && item.metric === reader.metric);
      if (!limit || limit.coverage !== "sampled" || !(limit.maximum >= 0 && Number.isFinite(limit.maximum)))
        return deliveryFailure("A sampled channel requires a finite sampled error budget.", path);
      selection.tolerance = limit.maximum;
      sampled.push(i);
    }
    let previous: number = -Infinity;
    let last: number = 0;
    for (const time of track.times) {
      if (!(time > previous && time >= 0 && time <= clip.duration)) return deliveryFailure("Invalid source key order.", path);
      previous = time;
      if (time <= localStart || time >= localEnd) continue;
      const relative: number = time - localStart;
      const encoded: number = Math.fround(relative);
      if (!(encoded > last && Number.isFinite(encoded)) ||
        ((track.interpolation === "STEP" || track.interpolation === "CUBICSPLINE") && encoded !== relative))
        return deliveryFailure("A required knot is not representable.", path);
      cuts.add(time);
      last = encoded;
    }
    const duration: number = localEnd - localStart;
    if (!snapshot && !(source && track.interpolation === "STEP") &&
      (!(Math.fround(duration) > last && Number.isFinite(Math.fround(duration))) ||
        ((track.interpolation === "STEP" || track.interpolation === "CUBICSPLINE") && duration !== Math.fround(duration))))
      return deliveryFailure("An encoded interval collapses or displaces an exact key.", path);
    active.push(selection);
  }

  const times: number[] = [...cuts].sort((a: number, b: number): number => a - b);
  const observations: Map<number, readonly Float64Array[]> = new Map();
  const evaluate: NonNullable<typeof clip.sample> = clip.sample;
  function reserve(size: number, calls: number): boolean {
    bytes += size;
    samples += calls;
    return bytes <= budget && samples <= remaining;
  }
  function sample(t: number, side: "at" | "before" | "after" = "at"): readonly Float64Array[] | null {
    const present: readonly Float64Array[] | undefined = observations.get(t);
    if (side === "at" && present) return present;
    if (!reserve(0, 1)) return null;
    const values: ReturnType<typeof evaluate> = evaluate(t, side);
    if (!("length" in values) || values.length !== readers.length) return null;
    const copy: Float64Array[] = [];
    for (const [i, value] of values.entries()) {
      const width: number = active[i]!.channel.path === "coneAngle" ? 2 : value.length;
      if (!(Number.isSafeInteger(width) && width > 0) || !reserve(width * Float64Array.BYTES_PER_ELEMENT, 0)) return null;
      const tuple: Float64Array | null = readers[i]!.read(value);
      if (!tuple || (rows.length && tuple.length !== rows[0]![i]!.length)) return null;
      copy.push(tuple);
    }
    if (side === "at") observations.set(t, copy);
    probes.push({ second: t === localEnd ? output[1] : origin + (t - localStart),
      channels: paths, ...(side === "at" ? {} : { side: side === "before" ? "left" : "right" }) });
    rows.push(copy);
    instants.push(t);
    return copy;
  }

  const knots: Set<number>[] = tracks.map((track): Set<number> => new Set(track.times));
  let previous: readonly Float64Array[] | undefined;
  for (const t of times) {
    const actual: readonly Float64Array[] | null = sample(t);
    if (!actual) return deliveryFailure("A source probe was invalid or over budget.");
    for (const side of ["before", "after"] as const) {
      if (side === "before" ? t === localStart : t === localEnd) continue;
      const limit: readonly Float64Array[] | null = sample(t, side);
      if (!limit) return deliveryFailure("A source limit was invalid or over budget.");
      for (const [i, track] of tracks.entries()) {
        const reference: readonly Float64Array[] = side === "before" && track.interpolation === "STEP" ? previous! : actual;
        if (trackResidual(track.path, limit[i]!, reference[i]!) !== 0)
          return deliveryFailure("One-sided limits contradict the channel law.", paths[i]);
      }
    }
    for (const [i, track] of tracks.entries()) {
      if (t === localStart) active[i] = { ...active[i]!, width: actual[i]!.length };
      if (t === localStart || t === localEnd || knots[i]!.has(t)) active[i]!.keys.set(t, Array.from(actual[i]!));
      else if (track.interpolation === "STEP" && trackResidual(track.path, actual[i]!, previous![i]!) !== 0)
        return deliveryFailure("An undeclared step was observed.", paths[i]);
    }
    previous = actual;
  }
  if (sampled.length) {
    const error: IAutoMovieExportError | null = refineDelivery(entryId, localStart, active, times, sample);
    if (error) return deliveryFailure(error.reason);
  }
  for (const [i, track] of active.entries()) {
    const keys: number[] = [...track.keys.keys()].sort((a: number, b: number): number => a - b);
    const packed: ReturnType<typeof packDeliveryTrack> = packDeliveryTrack(track.channel,
      { ...bindings[i]!, path: paths[i]! }, keys, (time: number): Float64Array => observations.get(time)![i]!,
      reserve, source !== null);
    if (!packed) return deliveryFailure("A rotation, spline, time or capture reservation cannot be represented.", paths[i]);
    for (const channel of packed) channels.push(channel);
    laws.push({ path: track.channel.path, source: [...track.channel.source], interpolation: track.channel.interpolation,
      times: keys.slice(0, packed[0]!.times.length) });
    if (track.channel.interpolation !== "sampled") continue;
    for (const time of keys) {
      const displaced: number = localStart + Math.fround(time - localStart);
      if (displaced > localStart && displaced < localEnd && displaced !== time && !sample(displaced))
        return deliveryFailure("Unable to compare the displaced output knot on the source clock.");
    }
  }
  return result();
}
