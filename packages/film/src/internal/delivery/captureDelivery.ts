import type {
  IAutoMovieCompilerLocated, IAutoMovieResult,
  AutoMovieExportMetric, IAutoMovieExportError, IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import { deliveryTrackError } from "./deliveryTrackError";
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
  options: Omit<IAutoMovieExportOptions, "revision">,
  spatial: boolean = false,
  priorSamples: number = 0,
): IAutoMovieResult<IDeliveryCapture, IAutoMovieCompilerLocated<IAutoMovieExportError>, null> {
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
  function result(): ReturnType<typeof captureDelivery> {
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
    if (!Object.hasOwn(DELIVERY_PROPERTIES, track.path))
      return deliveryFailure(`The delivery does not know the animated property "${track.path}".`, [entryId, ...track.source, track.path]);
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
      if (!limit || limit.coverage !== "sampled" || limit.maximum < 0)
        return deliveryFailure("A sampled channel requires a finite sampled error budget.", ["animation"], "loss", reader.metric);
      selection.tolerance = limit.maximum;
      sampled.push(i);
    }
    let previous: number = -Infinity;
    let last: number = 0;
    for (const time of track.times) {
      if (time <= previous || time < 0 || time > clip.duration) return deliveryFailure("Invalid source key order.", path, "interval", time);
      previous = time;
      if (time <= localStart || time >= localEnd) continue;
      const relative: number = time - localStart;
      const encoded: number = Math.fround(relative);
      // Binary32 overflow check on encoded knot time.
      if (encoded <= last || encoded === Infinity ||
        ((track.interpolation === "STEP" || track.interpolation === "CUBICSPLINE") && encoded !== relative))
        return deliveryFailure("A required knot is not representable.", ["clips"], "interval", time);
      cuts.add(time);
      last = encoded;
    }
    const duration: number = localEnd - localStart;
    const encodedDuration: number = Math.fround(duration);
    // Binary32 overflow check on encoded interval duration.
    if (!snapshot && !(source && track.interpolation === "STEP") &&
      (encodedDuration <= last || encodedDuration === Infinity ||
        ((track.interpolation === "STEP" || track.interpolation === "CUBICSPLINE") && duration !== encodedDuration)))
      return deliveryFailure("An encoded interval collapses or displaces an exact key.", ["clips"], "interval", localEnd);
    active.push(selection);
  }

  const times: number[] = [...cuts].sort((a: number, b: number): number => a - b);
  const observations: Map<number, readonly Float64Array[]> = new Map();
  const evaluate: NonNullable<typeof clip.sample> = clip.sample;
  let refusal: IAutoMovieExportError | undefined;
  function reserve(size: number, calls: number): boolean {
    bytes += size;
    samples += calls;
    if (Number.isSafeInteger(bytes) && samples <= remaining) return true;
    refusal = deliveryTrackError("capacity", "limits.samples", priorSamples + samples, "The remaining sample reservation",
      "The interval remains unresolved because the capture needs more observations than were reserved.", "Increase the sample limit or reduce the interval.");
    return false;
  }
  function sample(t: number, side: "at" | "before" | "after" = "at"): readonly Float64Array[] | null {
    const present: readonly Float64Array[] | undefined = observations.get(t);
    if (side === "at" && present) return present;
    if (!reserve(0, 1)) return null;
    const values: ReturnType<typeof evaluate> = evaluate(t, side);
    if ("domain" in values) {
      refusal = values;
      return null;
    }
    if (values.length !== readers.length) return null;
    const copy: Float64Array[] = new Array<Float64Array>(readers.length);
    for (let i: number = 0; i < readers.length; ++i) {
      const value: ArrayLike<number> = values[i]!;
      const width: number = value.length * DELIVERY_PROPERTIES[active[i]!.channel.path].streams.length;
      if (!Number.isSafeInteger(width) || width <= 0 || !reserve(width * Float64Array.BYTES_PER_ELEMENT, 0)) return null;
      const tuple: Float64Array | null = readers[i]!.read(value);
      if (!tuple || (rows.length && tuple.length !== rows[0]![i]!.length)) return null;
      copy[i] = tuple;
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
  for (let ti: number = 0; ti < times.length; ++ti) {
    const t: number = times[ti]!;
    const actual: readonly Float64Array[] | null = sample(t);
    if (!actual) return deliveryFailure(refusal ?? "A source probe was invalid.", [refusal ? entryId : "sample"], "binding", t);
    for (let s: number = 0; s < 2; ++s) {
      const side: "before" | "after" = s === 0 ? "before" : "after";
      if (s === 0 ? t === localStart : t === localEnd) continue;
      const limit: readonly Float64Array[] | null = sample(t, side);
      if (!limit) return deliveryFailure(refusal ?? "A source limit was invalid.", [refusal ? entryId : "sample"], "binding", t);
      for (let i: number = 0; i < tracks.length; ++i) {
        const track: IAutoMovieExportSource.IChannel = tracks[i]!;
        const reference: readonly Float64Array[] = s === 0 && track.interpolation === "STEP" ? previous! : actual;
        if (trackResidual(track.path, limit[i]!, reference[i]!) !== 0)
          return deliveryFailure("One-sided limits contradict the channel law.", ["clips"], "interval", t);
      }
    }
    for (let i: number = 0; i < tracks.length; ++i) {
      const track: IAutoMovieExportSource.IChannel = tracks[i]!;
      const tuple: Float64Array = actual[i]!;
      if (t === localStart) active[i] = { ...active[i]!, width: tuple.length };
      if (t === localStart || t === localEnd || knots[i]!.has(t)) {
        const key: number[] = new Array<number>(tuple.length);
        for (let k: number = 0; k < tuple.length; ++k) key[k] = tuple[k]!;
        active[i]!.keys.set(t, key);
      } else if (track.interpolation === "STEP" && trackResidual(track.path, tuple, previous![i]!) !== 0)
        return deliveryFailure("An undeclared step was observed.", paths[i], "binding", t);
    }
    previous = actual;
  }
  if (spatial) {
    for (let i: number = 1; i < times.length; ++i) {
      const left: number = times[i - 1]!;
      const middle: number = left + (times[i]! - left) / 2;
      if (!sample(middle)) return deliveryFailure(refusal ?? "Invalid skin observation.", [entryId], "binding", middle);
    }
  }
  if (sampled.length) {
    const error: IAutoMovieExportError | null = refineDelivery(entryId, localStart, active, times, sample);
    if (error) return deliveryFailure(refusal ?? error);
  }
  for (const [i, track] of active.entries()) {
    const keys: number[] = [...track.keys.keys()].sort((a: number, b: number): number => a - b);
    const packed: ReturnType<typeof packDeliveryTrack> = packDeliveryTrack(track.channel,
      { ...bindings[i]!, path: paths[i]! }, keys, (time: number): Float64Array => observations.get(time)![i]!,
      reserve, source !== null, (error): void => { refusal = error; });
    if (!packed) {
      if (!refusal && source && track.channel.interpolation === "STEP")
        return deliveryFailure("The terminal step cannot be represented at its exact instant.",
          ["clip", "take", ...track.channel.source, track.channel.path], "interval", localEnd);
      return deliveryFailure(refusal ?? "A rotation, spline or time cannot be represented.", paths[i]);
    }
    for (const channel of packed) channels.push(channel);
    laws.push({ path: track.channel.path, source: [...track.channel.source], interpolation: track.channel.interpolation,
      times: keys.slice(0, packed[0]!.times.length) });
    if (track.channel.interpolation !== "sampled") continue;
    for (const time of keys) {
      const displaced: number = localStart + Math.fround(time - localStart);
      if (displaced > localStart && displaced < localEnd && displaced !== time && !sample(displaced))
        return deliveryFailure(refusal ?? "Unable to compare the displaced output knot on the source clock.", paths[i], "interval", time);
    }
  }
  return result();
}
