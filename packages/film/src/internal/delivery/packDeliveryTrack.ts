import type { IAutoMovieExportError, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryProperty } from "./IDeliveryProperty";
import { deliveryTrackError } from "./deliveryTrackError";
import { trackResidual } from "./trackResidual";
import { turnKeepsDirection } from "./turnKeepsDirection";

// glTF f6925ecaa292 Specification.adoc:3400–3484. Endpoint derivatives
// outside the selected interval are unused. Preserve encodeGltfTrack's
// convex-control scale test and its signed source and encoded arc test.
export function packDeliveryTrack(
  track: IAutoMovieExportSource.IChannel,
  binding: IAutoMovieFilmDeliveryPlan.IBinding,
  keys: readonly number[],
  read: (time: number) => Float64Array,
  reserve: (bytes: number, samples: number) => boolean,
  editorial: boolean,
  refuse: (error: IAutoMovieExportError) => void,
): IAutoMovieFilmDeliveryPlan.IChannel[] | null {
  const property: IDeliveryProperty = DELIVERY_PROPERTIES[track.path];
  const interpolation: IAutoMovieFilmDeliveryPlan.IStream["interpolation"] = keys.length === 1 ? "STEP" :
    track.interpolation === "sampled" ? "LINEAR" : track.interpolation;
  const times: number[] = [];
  const values: number[][] = [];
  const cubic: boolean = interpolation === "CUBICSPLINE";
  for (let i: number = 0; i < keys.length; ++i) {
    const t: number = keys[i]!;
    const tuple: Float64Array = read(t);
    const relative: number = t - keys[0]!;
    const encoded: number = Math.fround(relative);
    const previous: number[] | undefined = values[i - 1];
    if (encoded !== relative && interpolation !== "LINEAR") {
      if (editorial && interpolation === "STEP" && previous && i === keys.length - 1 &&
        trackResidual(track.path, tuple, previous) === 0) continue;
      return null;
    }
    // Reject binary32 conversion overflow or non-increasing encoded key times.
    if (Math.abs(encoded) < Infinity && (i === 0 || encoded > Math.fround(times[i - 1]!))) {
      // Valid encoded timestamp.
    } else return null;
    times.push(relative);
    if (!reserve((1 + tuple.length * (cubic ? 3 : 1)) * Float64Array.BYTES_PER_ELEMENT, 0)) return null;
    if (cubic) {
      if (!track.derivative) return null;
      for (let k: number = 0; k < tuple.length; ++k)
        if (tuple[k] !== Math.fround(tuple[k]!)) return null;
      const data: number[] = new Array<number>(tuple.length * 3).fill(0);
      for (let k: number = 0; k < tuple.length; ++k) data[tuple.length + k] = tuple[k]!;
      for (let sign: number = -1; sign <= 1; sign += 2) {
        const neighbor: number | undefined = keys[i + sign];
        if (neighbor === undefined) continue;
        if (!reserve(0, 1)) return null;
        const rate: ArrayLike<number> = track.derivative(t, sign < 0 ? "before" : "after");
        if (rate.length !== tuple.length) return null;
        const base: number = (sign + 1) * tuple.length;
        for (let j: number = 0; j < rate.length; ++j) {
          const value: number = rate[j]!;
          // Reject binary32 conversion overflow, non-binary32 tangent, or a cubic scale control
          // below zero. A knot of zero may rest there.
          if (
            Math.abs(value) < Infinity &&
            value === Math.fround(value) &&
            (!property.positive || tuple[j]! + (neighbor - t) * value / 3 > 0 || (tuple[j] === 0 && value === 0))
          )
            data[base + j] = value;
          else return null;
        }
      }
      if (property.measure === "turn" && previous) {
        const third: number = (t - keys[i - 1]!) / 3;
        const start: number[] = previous.slice(4, 8);
        const end: number[] = data.slice(4, 8);
        if (!turnKeepsDirection([start, start.map((x, k): number => x + third * previous[8 + k]!),
          end.map((x, k): number => x - third * data[k]!), end])) {
          refuse(deliveryTrackError("interval", JSON.stringify(binding.path), t, "A cubic turn away from zero",
            "The rotation curve passes zero, where it has no direction.", "Insert an intermediate orientation or change the rates."));
          return null;
        }
      }
      values.push(data);
      continue;
    }
    const row: number[] = new Array<number>(tuple.length);
    for (let j: number = 0; j < tuple.length; ++j) row[j] = tuple[j]!;
    if (property.measure === "turn" && previous) {
      let source: number = 0;
      let target: number = 0;
      for (let j: number = 0; j < 4; ++j) {
        source += previous[j]! * row[j]!;
        target += Math.fround(previous[j]!) * Math.fround(row[j]!);
      }
      if (interpolation !== "STEP" && (!source || !target || (source < 0) !== (target < 0))) {
        refuse(deliveryTrackError("interval", JSON.stringify(binding.path), t, "One unambiguous rotation arc",
          "The rotation has an ambiguous or changed shortest path.", "Insert an intermediate orientation."));
        return null;
      }
      if (target < 0) for (let j: number = 0; j < 4; ++j) row[j] = -row[j]!;
    }
    values.push(row);
  }
  const { streams } = property;
  if (streams.length === 1 || binding.type !== "pointer") return [{ ...binding, interpolation, times, values }];
  const parent: string = binding.pointer.slice(1, -streams[0].length);
  return streams.map((name, i): IAutoMovieFilmDeliveryPlan.IChannel =>
    ({ ...binding, interpolation, times, pointer: `/${parent}${name}`, values: values.map((row): number[] => [row[i]!]) }));
}
