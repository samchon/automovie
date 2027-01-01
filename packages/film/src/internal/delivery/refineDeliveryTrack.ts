import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryIntervalError } from "./deliveryIntervalError";
import { deliveryTrackError } from "./deliveryTrackError";

const { measureChannelDifference } = AutoMovieGeometryAnimationChannelsOperations;

/**
 * Refine a continuous sampled channel in source seconds. Check the quarter
 * points as well as the midpoint so a crossing at the midpoint cannot hide
 * both lobes. No finite check set proves a continuous bound for a black box.
 * An interval that the file cannot divide is told and keeps its two keys. The
 * answer is the error of the source, or null.
 *
 * @param borrowed Previously probed [left, pivot, right, dyadic] interval
 *   whose chord failed a peer observation. A dyadic pivot can differ by
 *   one binary64 step from a midpoint recomputed from the endpoints.
 * @param cuts Ordered mandatory observations from distinct channel clocks.
 */
export function refineDeliveryTrack(
  track: IDeliveryTrack,
  start: number,
  tolerance: number,
  sample: (time: number) => ArrayLike<number> | IAutoMovieExportError,
  clip: string,
  tell: (error: IAutoMovieExportError) => void,
  split?: (left: number, right: number, middle: number) => void,
  borrowed?: readonly [number, number, number, boolean],
  cuts?: readonly number[],
): IAutoMovieExportError | null {
  // The midpoint of a child is the parent's observed quarter point.
  // Recomputing its seconds via the rounded pivot can differ by an ulp.
  const stack: [number, number, number, ArrayLike<number> | undefined][] = [];
  const width: number = track.width;
  const isRotation: boolean = track.measure === "turn";
  const estimate: number[] = new Array<number>(width);
  const a32: Float64Array = new Float64Array(width);
  const d32: Float64Array = new Float64Array(width);
  const points: number[] = [];
  const ratios: number[] = [];
  const rows: ArrayLike<number>[] = [];
  let activeSlerp: ReturnType<typeof AutoMovieGeometryQuaternion.prepareArc> | null = null;
  function error(ratio: number, value: ArrayLike<number>): number {
    if (activeSlerp !== null) {
      const q: IAutoMovieQuaternion = activeSlerp(ratio);
      estimate[0] = q.x;
      estimate[1] = q.y;
      estimate[2] = q.z;
      estimate[3] = q.w;
    } else {
      for (let i: number = 0; i < width; ++i)
        estimate[i] = a32[i]! + ratio * d32[i]!;
    }
    return measureChannelDifference(track.measure, estimate, value);
  }
  if (borrowed) {
    // The parent passed its own probes but failed a sibling's observation.
    // Reuse its original quarters as the children's exact midpoint clocks.
    const [left, middle, right, centered] = borrowed;
    // Preserve the source witness for an already collapsed parent. For a
    // distinct pair, neither endpoint may lose its value to a rounded key.
    if (Math.fround(left - start) < Math.fround(right - start) &&
        !canInsert(left, middle, right)) return null;
    const first: number = centered
      ? left + 0.25 * (right - left)
      : left + (middle - left) / 2;
    const last: number = centered
      ? left + 0.75 * (right - left)
      : middle + (right - middle) / 2;
    const invalid: IAutoMovieExportError | null = grid(left, middle, first) ??
      grid(middle, right, last);
    const key: ArrayLike<number> | IAutoMovieExportError = sample(middle);
    if ("domain" in key) return key;
    track.keys.set(middle, Array.isArray(key) ? key : Array.from(key));
    if (invalid) {
      tell(invalid);
      return null;
    }
    if (centered) {
      const a: ArrayLike<number> | IAutoMovieExportError = sample(first);
      if ("domain" in a) return a;
      const b: ArrayLike<number> | IAutoMovieExportError = sample(last);
      if ("domain" in b) return b;
      stack.push([middle, right, last, b], [left, middle, first, a]);
    } else stack.push([middle, right, 0, undefined], [left, middle, 0, undefined]);
  } else {
    const keys: number[] = Array.from(track.keys.keys());
    for (let i: number = keys.length - 1; i > 0; --i)
      stack.push([keys[i - 1]!, keys[i]!, 0, undefined]);
  }
  let cursor: number = 0;
  while (stack.length) {
    const [left, right, pivot, inherited] = stack.pop()!;
    const a: ArrayLike<number> = track.keys.get(left)!;
    const b: ArrayLike<number> = track.keys.get(right)!;
    const invalid: IAutoMovieExportError | null = grid(
      left,
      right,
      inherited ? pivot : undefined,
    );
    if (invalid) {
      tell(invalid);
      continue;
    }
    activeSlerp = isRotation
      ? AutoMovieGeometryQuaternion.prepareArc(quaternion(a), quaternion(b))
      : null;
    if (activeSlerp === null) {
      for (let i: number = 0; i < width; ++i) {
        const x: number = Math.fround(a[i]!);
        a32[i] = x;
        d32[i] = Math.fround(b[i]!) - x;
      }
    }
    let worst: number = 0;
    let witness: number = left;
    for (let i: number = 0; i < 3; ++i) {
      const time: number = points[i]!;
      const value: ArrayLike<number> | IAutoMovieExportError = i === 1 && inherited !== undefined
        ? inherited
        : sample(time);
      if ("domain" in value) return value;
      rows[i] = value;
      const residual: number = error(ratios[i]!, value);
      if (residual > worst) {
        worst = residual;
        witness = time;
      }
    }
    // A verified change of slope need not be dyadic. Prefer the cut
    // when it explains at least the worst observed deviation. Weaker
    // witnesses on a smooth curve should not displace the midpoint.
    if (cuts) {
      while (cursor < cuts.length && cuts[cursor]! <= left) ++cursor;
      const lo: number = Math.fround(left - start);
      const hi: number = Math.fround(right - start);
      let cut: number = left;
      let maximum: number = worst;
      for (let i: number = cursor; i < cuts.length && cuts[i]! < right; ++i) {
        const time: number = cuts[i]!;
        const value: ArrayLike<number> | IAutoMovieExportError = sample(time);
        if ("domain" in value) return value;
        const residual: number = error((time - start - lo) / (hi - lo), value);
        if (residual > tolerance && residual >= maximum) {
          if (!canInsert(left, time, right)) continue;
          maximum = residual;
          cut = time;
        }
      }
      if (cut > left && cut !== points[1]) {
        // When the whole excursion lay between passing probes, retain
        // its observed shoulders. Otherwise a new chord to a remote
        // endpoint may erase the return to the original trajectory.
        const keys: number[] = [left, cut, right];
        if (worst <= tolerance) {
          const index: number = points.findIndex(
            (p: number): boolean => p > cut,
          );
          if (index >= 0 && canInsert(cut, points[index]!, right))
            keys.splice(2, 0, points[index]!);
          if (index !== 0) {
            const before: number = points[index < 0 ? 2 : index - 1]!;
            if (before !== cut && canInsert(left, before, cut))
              keys.splice(1, 0, before);
          }
        }
        for (let i: number = keys.length - 1; i > 0; --i) {
          if (i < keys.length - 1) {
            const value: ArrayLike<number> | IAutoMovieExportError = sample(keys[i]!);
            if ("domain" in value) return value;
            track.keys.set(keys[i]!, Array.isArray(value) ? value : Array.from(value));
          }
          stack.push([keys[i - 1]!, keys[i]!, 0, undefined]);
        }
        // Subdivision cannot change playback at an encoded knot. Check
        // the mandatory turn there before refining the two slopes. The
        // final retiming pass reuses this sample from the clip cache.
        const encoded: number = start + Math.fround(cut - start);
        if (encoded !== cut && encoded > left && encoded < right) {
          const reference: ArrayLike<number> | IAutoMovieExportError = sample(encoded);
          if ("domain" in reference) return reference;
          const key: ArrayLike<number> = track.keys.get(cut)!;
          for (let i: number = 0; i < track.width; ++i)
            estimate[i] = Math.fround(key[i]!);
          const distance: number = measureChannelDifference(
            track.measure,
            estimate,
            reference,
          );
          if (distance > tolerance)
            tell(deliveryTrackError("loss", address(), distance, `Sampled ${track.metric} at most ${tolerance}`,
              `The turn at ${cut} seconds exceeds its budget at the encoded knot ${encoded}.`,
              "Use a closer local clock origin or split the clip at the turn."));
        }
        continue;
      }
    }
    if (worst > tolerance) {
      const middle: number = points[1]!;
      if (!canInsert(left, middle, right)) continue;
      const midValue: ArrayLike<number> = rows[1]!;
      track.keys.set(middle, Array.isArray(midValue) ? midValue : Array.from(midValue));
      split?.(left, right, middle);
      stack.push(
        [middle, right, points[2]!, rows[2]!],
        [left, middle, points[0]!, rows[0]!],
      );
    } else if (worst > (track.residual ?? 0)) {
      track.residual = worst;
      track.witness = witness;
    }
  }
  return null;

  // A valid binary64 probe ratio does not guarantee a distinct binary32 key.
  function canInsert(left: number, time: number, right: number): boolean {
    const key: number = Math.fround(time - start);
    if (Math.fround(left - start) < key && key < Math.fround(right - start))
      return true;
    tell(deliveryIntervalError(clip, track, time));
    return false;
  }

  function grid(
    left: number,
    right: number,
    pivot?: number,
  ): IAutoMovieExportError | null {
    const first: number = Math.fround(left - start);
    const last: number = Math.fround(right - start);
    // Reject binary32 conversion overflow or collapsed encoded endpoints.
    if (first < last && last < Infinity) {
      // Valid encoded subinterval.
    } else
      return deliveryIntervalError(clip, track, right);
    // Establish that the entire verification grid is usable before asking
    // the provider for a pose. A shot evaluator can resolve many joints.
    for (let i: number = 0; i < 3; ++i) {
      const time: number = i === 1 && pivot !== undefined
        ? pivot
        : left + (i + 1) * 0.25 * (right - left);
      if (time > left && time < right) {
        // Distinct interior sample instant.
      } else
        return deliveryTrackError("interval", address(), time, "Distinct verification instants",
          "The source clock cannot resolve this interval.", "Change the time origin.");
      const ratio: number = (time - start - first) / (last - first);
      if (ratio > 0 && ratio < 1) {
        // Interior encoded ratio.
      } else
        return deliveryTrackError("interval", address(), time, "An interior encoded sample",
          `Rounding moved the check outside the encoded interval for [${left}, ${right}] seconds.`,
          "Check continuity at this interval or use a closer local time origin.");
      points[i] = time;
      ratios[i] = ratio;
    }
    return null;
  }

  function address(): string {
    return JSON.stringify([
      "clip",
      clip,
      ...track.channel.source,
      track.channel.path,
    ]);
  }

  function quaternion(value: ArrayLike<number>): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize({
      x: Math.fround(value[0]!),
      y: Math.fround(value[1]!),
      z: Math.fround(value[2]!),
      w: Math.fround(value[3]!),
    });
  }
}
