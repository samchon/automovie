import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { deliveryTrackError } from "./deliveryTrackError";
import type { IDeliveryTrack } from "./IDeliveryTrack";
import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import { trackResidual } from "./trackResidual";
import { prepareDeliveryArc } from "./prepareDeliveryArc";

/**
 * Replay the packed curve at every additional observed source instant.
 * Limits already match the corresponding actual or preceding STEP value.
 * Check the declared law independently of the recipient's rounding error.
 */
export function verifyDeliveryObservations(
  track: IDeliveryTrack,
  start: number,
  ordered: readonly number[],
  times: Float32Array,
  data: Float32Array,
  outcomes: IAutoMovieExportOutcome[],
  index: number,
  samples: ReadonlyMap<number, number[][]> | undefined,
  adaptive: number,
): IAutoMovieExportError | null {
  const { width, observations, channel } = track;
  const turns: boolean = DELIVERY_PROPERTIES[channel.path].measure === "turn";
  if (!observations && adaptive < 0) return null;
  const outcome: IAutoMovieExportOutcome = outcomes[index]!;
  const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
  if (evidence.type !== "measured") return null;
  const actual: number[] = new Array<number>(width);
  const declared: number[] = new Array<number>(width);
  // Refinement can revisit an interval out of order. Binary32 rounding
  // moves both keys and times, so keep the source and recipient arcs apart.
  type Arc = ReturnType<typeof prepareDeliveryArc>;
  let packedArcs: Map<number, Arc> | undefined;
  let sourceArcs: Map<number, Arc> | undefined;
  let maximum: number = evidence.maximum;
  let witness: number | undefined;
  let contradiction: number | undefined;
  let changed: boolean = outcome.status !== "preserved";
  if (observations) {
    const value: number[] = new Array<number>(width);
    for (let row: number = 0; row < track.observed!; row += width + 1) {
      for (let i: number = 0; i < width; ++i)
        value[i] = observations[row +
        1 +
        i]!;
      check(observations[row]!, value);
    }
  } else if (samples) {
    for (const [time, frame] of samples)
      if (!track.keys.has(time)) check(time, frame[adaptive]!);
  }
  if (witness !== undefined)
    outcomes[index] = {
      ...outcome, status: adaptive >= 0 ? "baked" : changed ? "approximated" : "preserved",
      evidence: [{ ...evidence, maximum,
        witness: ["observed-curve", channel.interpolation, "local-second", String(witness), "keys", String(times.length)] }],
    };
  return contradiction === undefined
    ? null
    : deliveryTrackError(
        "binding",
        JSON.stringify(outcome.source),
        contradiction,
        "A consistent " + channel.interpolation + " channel",
        "An observed value contradicts the declared interpolation.",
        "Declare all keys or use an accurate sampled evaluator.",
      );

  function check(time: number, observed: number[]): void {
    const seconds: number = time - start;
    const left: number = floorKey(times, seconds);
    const right: number = Math.min(left + 1, times.length - 1);
    const duration: number = times[right]! - times[left]!;
    const u: number = duration === 0 ? 0 : (seconds - times[left]!) / duration;
    let scale: number = 0;
    if (channel.interpolation === "STEP") {
      const held: number[] = track.keys.get(ordered[left]!)!;
      if (trackResidual(track.channel.path, held, observed) !== 0) contradiction ??= time;
      for (let k: number = 0; k < width; ++k)
        actual[k] = data[width * left +
        k]!;
    } else if (channel.interpolation === "CUBICSPLINE") {
      // Cubic admission requires exact FLOAT times, values and tangents.
      const a: number = width * (3 * left + 1);
      const b: number = width * (3 * right + 1);
      const v: number = 1 - u;
      for (let k: number = 0; k < width; ++k) {
        const x: number = data[a + k]!;
        const y: number = data[b + k]!;
        const m: number = duration * data[a + width + k]!;
        const n: number = duration * data[b - width + k]!;
        scale =
          Math.max(scale, Math.abs(x) + Math.abs(y) + Math.abs(m) + Math.abs(n));
        const value: number = v * v * ((1 +
          2 * u) * x +
          u * m) +
          u * u * ((1 +
          2 * v) * y -
          v * n);
        actual[k] = value;
        declared[k] = value;
      }
      // Dividing a short polynomial by its length magnifies its rounding.
      if (turns) scale /= Math.hypot(...actual);
    } else {
      interpolate(actual, data, width * left, data, width * right, left, u);
      if (adaptive < 0) {
        const lo: number = floorKey(ordered, time);
        const hi: number = Math.min(lo + 1, ordered.length - 1);
        const a: number[] = track.keys.get(ordered[lo]!)!;
        const b: number[] = track.keys.get(ordered[hi]!)!;
        interpolate(
          declared,
          a,
          0,
          b,
          0,
          lo,
          lo === hi ? 0 : (time - ordered[lo]!) / (ordered[hi]! - ordered[lo]!),
        );
        for (let k: number = 0; k < width; ++k)
          scale = Math.max(scale, Math.abs(a[k]!) + Math.abs(b[k]!));
      }
    }
    // Use the two source evaluations' arithmetic scale to distinguish
    // representational noise from contradictory motion. Hermite needs
    // fewer than 32 scalar operations per component. Two evaluation
    // orders and a three-component norm motivate this conservative screen.
    // It never discounts the measured residual or certifies an error bound.
    if (adaptive < 0 && channel.interpolation !== "STEP" &&
      trackResidual(track.channel.path, declared, observed) > 64 * Number.EPSILON * scale)
      contradiction ??= time;
    const residual: number = trackResidual(track.channel.path, actual, observed);
    // Two exact evaluations of the same packed affine segment can round
    // differently in binary64. Preserve the encoding status only on exact
    // agreement with an equivalent evaluation order. Keep every residual
    // in the budget, including the smaller ones after a larger witness.
    if (residual > 0 && !changed && adaptive < 0) {
      changed = channel.interpolation !== "LINEAR" || turns
        || ordered[left]! - start !== times[left] || ordered[right]! - start !== times[right];
      for (let k: number = 0; k < width && !changed; ++k) {
        const x: number = data[left * width + k]!;
        const y: number = data[right * width + k]!;
        const value: number = observed[k]!;
        changed = value !== actual[k] && value !== (1 - u) * x + u * y
          && value !== x + (seconds - times[left]!) * (y - x) / duration;
      }
    }
    if (residual > maximum) {
      maximum = residual;
      witness = time;
    }
  }

  function interpolate(
    target: number[], a: ArrayLike<number>, x: number, b: ArrayLike<number>, y: number, interval: number, u: number,
  ): void {
    if (turns) {
      const arcs: Map<number, Arc> = target === actual
        ? (packedArcs ??= new Map())
        : (sourceArcs ??= new Map());
      let arc: Arc | undefined = arcs.get(interval);
      if (!arc) {
        arc = prepareDeliveryArc(quaternion(a, x), quaternion(b, y));
        arcs.set(interval, arc);
      }
      const q: IAutoMovieQuaternion = arc(u);
      target[0] = q.x;
      target[1] = q.y;
      target[2] = q.z;
      target[3] = q.w;
    } else
      for (let k: number = 0; k < width; ++k)
        target[k] = a[x + k]! + u * (b[y + k]! - a[x + k]!);
  }

  function quaternion(
    values: ArrayLike<number>,
    offset: number,
  ): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize({
      x: values[offset]!,
      y: values[offset + 1]!,
      z: values[offset + 2]!,
      w: values[offset + 3]!,
    });
  }

  function floorKey(keys: ArrayLike<number>, time: number): number {
    let lo: number = 0;
    let hi: number = keys.length;
    while (lo + 1 < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (keys[mid]! <= time) lo = mid;
      else hi = mid;
    }
    return lo;
  }
}
