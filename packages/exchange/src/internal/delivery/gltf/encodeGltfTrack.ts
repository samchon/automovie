import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfChannelTarget } from "./IGltfChannelTarget";
import type { IGltfTrack } from "./IGltfTrack";
import { appendGltfAnimationStream } from "./appendGltfAnimationStream";
import { gltfTrackError } from "./gltfTrackError";
import { isGltfNodePath } from "./isGltfNodePath";
import { measureGltfRetiming } from "./measureGltfRetiming";
import { verifyGltfObservations } from "./verifyGltfObservations";

/** Pack a local track. Equal time vectors share one sampler input accessor. */
export function encodeGltfTrack(
  buffer: IGltfBuffer,
  animation: IGltfAnimation,
  inputs: Map<string, number>,
  track: IGltfTrack,
  start: number,
  pointer: string,
  file: string,
  outcomes: IAutoMovieExportOutcome[],
  sample: (time: number) => number[] | IAutoMovieExportError,
  consume: () => boolean,
  verify: (() => IAutoMovieExportError | null)[],
  samples: ReadonlyMap<number, number[][]> | undefined,
  adaptive: number,
  interruption: () => IAutoMovieExportError | null,
): IAutoMovieExportError | null {
  const { path, interpolation } = track.channel;
  const source: string[] = [
    "clip",
    animation.name,
    ...track.channel.source,
    path,
  ];
  const count: number = track.keys.size;
  const cubic: boolean = interpolation === "CUBICSPLINE";
  const stride: number = cubic ? track.width * 3 : track.width;
  if (count > (buffer.limit - buffer.length) / (stride * 4)) return capacity();
  const times: Float32Array = new Float32Array(count);
  const data: Float32Array = new Float32Array(count * stride);
  let drift: number = 0;
  let shift: number = 0;
  let maximum: number = track.residual ?? 0;
  let witness: number = track.witness ?? start;
  let i: number = 0;
  const ordered: number[] = Array.from(track.keys.keys()).sort(
    (a, b): number => a - b,
  );
  for (const time of ordered) {
    const value: number[] = track.keys.get(time)!;
    const relative: number = time - start;
    const encoded: number = Math.fround(relative);
    if (!Number.isFinite(encoded) || (i > 0 && encoded <= times[i - 1]!)
      || ((interpolation === "STEP" || cubic) && encoded !== relative))
      return exportError("interval", JSON.stringify(source), time, "Ordered representable seconds",
        "The encoded clock collapses keys or shifts a discontinuity.", "Split the clip or change its origin.");
    const delta: number = Math.abs(encoded - relative);
    if (delta > drift) {
      drift = delta;
      shift = time;
    }
    times[i] = encoded;
    const offset: number = i * stride + (cubic ? track.width : 0);
    if (cubic) {
      for (const side of ["before", "after"] as const) {
        if (
          (i === 0 &&
          side === "before") ||
          (i === count - 1 &&
          side === "after")
        )
          continue;
        const prior: IAutoMovieExportError | null = interruption();
        if (prior) return prior;
        if (!consume()) return exportError("capacity", "limits.samples", time, "A derivative evaluation",
          "The derivative exceeds the sample limit.", "Increase the sample budget or shorten the clip.");
        const rate: ArrayLike<number> = track.channel.derivative!(time, side);
        const stopped: IAutoMovieExportError | null = interruption();
        if (stopped) return stopped;
        const sign: number = side === "before" ? -1 : 1;
        const duration: number = ordered[i + sign]! - time;
        if (rate.length !== track.width) return invalidSpline(time);
        for (let axis: number = 0; axis < track.width; ++axis) {
          const derivative: number = rate[axis]!;
          if (!Number.isFinite(derivative) || Math.fround(derivative) !== derivative
            || Math.fround(value[axis]!) !== value[axis]) return invalidSpline(time);
          // The curve lies in the convex hull of its equivalent Bezier
          // controls. Check interior controls as well as the sampled scales.
          if (
            path === "scale" &&
            !(value[axis]! + duration * derivative / 3 >
            0)
          )
            return invalidSpline(time);
          data[offset + sign * track.width + axis] = derivative;
        }
      }
    }
    if (path === "rotation" && i > 0) {
      let sourceDot: number = 0;
      let targetDot: number = 0;
      const previous: number[] = track.keys.get(ordered[i - 1]!)!;
      for (let j: number = 0; j < 4; ++j) {
        sourceDot += value[j]! * previous[j]!;
        targetDot += Math.fround(value[j]!) * data[offset - 4 + j]!;
      }
      // At a half-turn the two shortest arcs have opposite midpoints.
      // A rounding-induced sign reversal also switches to the other arc.
      if (
        interpolation !== "STEP" &&
        (sourceDot === 0 ||
        targetDot === 0 ||
        (sourceDot <
        0) !== (targetDot <
        0))
      )
        return exportError("interval", JSON.stringify(source), time, "An unambiguous shortest rotation",
          "The encoded endpoints do not determine the same unique arc.", "Add an intermediate orientation.");
      if (targetDot < 0)
        for (let j: number = 0; j < 4; ++j) value[j] = -value[j]!;
    }
    data.set(value, offset);
    const distance: number = gltfTrackError(
      track,
      data.subarray(offset, offset + track.width),
      value,
    );
    if (distance > maximum) {
      maximum = distance;
      witness = time;
    }
    ++i;
  }
  if (drift > 0) {
    const failure: IAutoMovieExportError | null = measureGltfRetiming(
      track,
      start,
      ordered,
      times,
      data,
      sample,
    );
    if (failure) return failure;
    if ((track.residual ?? 0) > maximum) {
      maximum = track.residual!;
      witness = track.witness!;
    }
  }
  const signature: string = times.join(",");
  let input: number | undefined = inputs.get(signature);
  if (input === undefined) {
    input = appendGltfAnimationStream(buffer, times, "SCALAR", true);
    if (input < 0) return capacity();
    inputs.set(signature, input);
  }
  const destination: IAutoMovieExportOutcome.IDestination = {
    file,
    pointer: pointer + "/channels/" + animation.channels.length,
  };
  if (isGltfNodePath(path)) {
    if (!bind({ node: track.node, path }, data,
      path === "weights" ? "SCALAR" : path === "rotation" ? "VEC4" : "VEC3")) return capacity();
  } else {
    const { pointer: property, inner } = track.optics!;
    // Keep the paired residual and interpolation in one vector until
    // glTF's separate scalar accessors require a split.
    for (
      const [axis, address] of
      (inner ? [property, inner] : [property]).entries()
    ) {
      const values: Float32Array = inner ? new Float32Array(count) : data;
      if (inner)
        for (let k: number = 0; k < count; ++k)
        values[k] = data[2 * k +
        axis]!;
      if (!bind({ path: "pointer", extensions: { KHR_animation_pointer: { pointer: address } } },
        values, path === "color" ? "VEC3" : "SCALAR")) return capacity();
    }
  }
  const sampled: boolean = interpolation === "sampled";
  const index: number = outcomes.length + 1;
  verify.push((): IAutoMovieExportError | null =>
    verifyGltfObservations(
      track,
      start,
      ordered,
      times,
      data,
      outcomes,
      index,
      samples,
      adaptive,
    ),
  );
  outcomes.push({
    source, destination, feature: "timing", status: drift > 0 ? "approximated" : "preserved",
    evidence: [{ type: "measured", metric: "time-s", maximum: drift, bound: drift,
      witness: ["second", String(shift)] }],
  }, {
    source, destination, feature: "animation",
    status: sampled ? "baked" : maximum > 0 ? "approximated" : "preserved",
    // The law describes a producer promise. Even an analytic comparison
    // of the two declared curves cannot certify an opaque provider.
    evidence: [{ type: "measured", metric: track.metric, maximum, bound: null,
      witness: [sampled ? "sampled-curve" : "declared-curve", interpolation,
        "local-second", String(witness), "keys", String(count)] }],
  });
  return null;

  function bind(
    target: IGltfChannelTarget,
    values: Float32Array,
    type: "SCALAR" | "VEC3" | "VEC4",
  ): boolean {
    const output: number = appendGltfAnimationStream(
      buffer,
      values,
      type,
      false,
    );
    if (output < 0) return false;
    animation.channels.push({ sampler: animation.samplers.length, target });
    animation.samplers.push({
      input: input!,
      output,
      interpolation: interpolation === "sampled" ? "LINEAR" : interpolation,
    });
    return true;
  }

  function invalidSpline(time: number): IAutoMovieExportError {
    return exportError(
      "binding",
      JSON.stringify(source),
      time,
      "Exactly representable cubic data",
      "The spline changes during encoding or cannot certify positive scale.",
      "Supply a sampled evaluator and explicit interpolation budget.",
    );
  }

  function capacity(): IAutoMovieExportError {
    return exportError(
      "capacity",
      JSON.stringify(source),
      count,
      "Key data within the output budget",
      "The track exceeds the available capacity.",
      "Increase the byte budget or narrow the selection.",
    );
  }
}
