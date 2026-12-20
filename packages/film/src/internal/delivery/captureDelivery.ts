import type { IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliverySpan } from "./IDeliverySpan";
import { deliveryFailure } from "./deliveryFailure";

// glTF f6925ecaa292 Specification.adoc:3158–3168,3223–3233 and
// glTF-Validator 40a561dad1bf animation.dart:235–262. A cubic key keeps
// independent incoming and outgoing derivatives in seconds.
export function captureDelivery(
  span: IDeliverySpan,
  bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[],
  remaining: number,
  budget: number,
): IFilmResult<IDeliveryCapture> {
  const { clip, entryId, output, source, origin, localStart, localEnd } = span;
  const probes: IAutoMovieFilmDeliveryPlan.IProbe[] = [];
  const rows: Float64Array[][] = [];
  const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
  const segment: IAutoMovieFilmDeliveryPlan.ISegment = { entryId, output, source, origin, probes };
  if (!clip) return bindings.length ? deliveryFailure("Static span has animation targets.") :
    { success: true, value: { segment, channels, rows, bytes: 0, samples: 0 } };
  const tracks: readonly IAutoMovieExportSource.IChannel[] | undefined = clip.channels;
  if (!tracks || !clip.sample || tracks.length !== bindings.length)
    return deliveryFailure("A composed evaluation or channel binding is missing.");
  const cuts: Set<number> = new Set([localStart, localEnd]);
  const destinations: Set<string> = new Set();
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
    let previous: number = -Infinity;
    for (const time of track.times) {
      if (!(time > previous && time >= 0 && time <= clip.duration)) return deliveryFailure("Invalid source key order.");
      if (time > localStart && time < localEnd) cuts.add(time);
      previous = time;
    }
  }
  const times: number[] = [...cuts].sort((a: number, b: number): number => a - b);
  const paths: (readonly string[])[] = bindings.map((b: IAutoMovieFilmDeliveryPlan.IBinding): readonly string[] => b.path);
  let samples: number = 0;
  let bytes: number = 0;
  const knots: Float64Array[][] = [];
  let previous: number = -Infinity;
  for (const [i, t] of times.entries()) {
    const relative: number = t - localStart;
    const encoded: number = Math.fround(relative);
    if (!(encoded > previous && Number.isFinite(encoded))) return deliveryFailure("Binary32 times collide.");
    previous = encoded;
    for (const side of ["before", "at", "after"] as const) {
      if ((side === "before" && i === 0) || (side === "after" && t === localEnd)) continue;
      if (++samples > remaining) return deliveryFailure("The source probe budget was exhausted.");
      const values: ReturnType<typeof clip.sample> = clip.sample(t, side);
      if (!("length" in values) || values.length !== tracks.length) return deliveryFailure("The bound evaluator refused a probe.");
      const copied: Float64Array[] = [];
      for (const [j, row] of values.entries()) {
        const width: number = tracks[j]!.path === "rotation" ? 4 :
          ["translation", "scale", "color"].includes(tracks[j]!.path) ? 3 : tracks[j]!.path === "weights" ? row.length : 1;
        bytes += row.length * Float64Array.BYTES_PER_ELEMENT;
        if (!(bytes <= budget && width > 0 && row.length === width) ||
          (i > 0 && knots[0]![j]!.length !== width)) return deliveryFailure("Invalid tuple width or capture size.");
        const tuple: Float64Array = Float64Array.from(row);
        if (!tuple.every(Number.isFinite)) return deliveryFailure("Nonfinite channel value.");
        const reference: Float64Array | undefined = side === "before" && tracks[j]!.interpolation === "STEP" ?
          knots[i - 1]?.[j] : side === "after" ? knots[i]?.[j] : undefined;
        if (reference && tuple.some((n: number, k: number): boolean => n !== reference[k]))
          return deliveryFailure("A channel disagrees with its declared step ownership.");
        copied.push(tuple);
      }
      if (side === "at") {
        if (i > 0) for (const [j, track] of tracks.entries())
          if (track.interpolation !== "STEP" &&
            copied[j]!.some((n: number, k: number): boolean => n !== rows[rows.length - 1]![j]![k]))
            return deliveryFailure("A continuous key disagrees with its incoming limit.");
        knots.push(copied);
      }
      probes.push({ second: t === localEnd ? output[1] : origin + relative,
        channels: paths, ...(side === "at" ? {} : { side: side === "before" ? "left" : "right" }) });
      rows.push(copied);
    }
  }
  for (const [i, track] of tracks.entries()) {
    const values: number[][] = [];
    const interpolation: IAutoMovieFilmDeliveryPlan.IStream["interpolation"] = times.length === 1 ? "STEP" :
      track.interpolation === "sampled" ? "LINEAR" : track.interpolation;
    for (const [j, t] of times.entries()) {
      const tuple: Float64Array = knots[j]![i]!;
      if (interpolation === "CUBICSPLINE") {
        samples += 2;
        bytes += tuple.byteLength * 2;
        if (!track.derivative || samples > remaining || bytes > budget) return deliveryFailure("Missing or over-budget cubic rates.");
        const left: number[] = Array.from(track.derivative(t, "before"));
        const right: number[] = Array.from(track.derivative(t, "after"));
        if (left.length !== tuple.length || right.length !== tuple.length || !left.every(Number.isFinite) || !right.every(Number.isFinite))
          return deliveryFailure("Invalid cubic tangent tuple.");
        values.push([...left, ...tuple, ...right]);
      } else values.push(Array.from(tuple));
    }
    channels.push({ ...bindings[i]!, interpolation, times: times.map((t: number): number => t - localStart), values });
  }
  return { success: true, value: { segment, channels, rows, bytes, samples } };
}
