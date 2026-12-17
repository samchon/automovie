import type { AnimationChannel, AnimationSampler, TypedArray } from "@gltf-transform/core";

/**
 * Play one reimported glTF channel at a local second.
 *
 * Follows the glTF 2.0 interpolation rules independently of the writer:
 * outside the keys the end values hold, STEP holds each key until the next,
 * LINEAR rotations take the shorter spherical arc, and CUBICSPLINE tangents
 * are rates per second scaled by the key interval.
 */
export function sampleGltfChannel(channel: AnimationChannel, seconds: number): number[] {
  const sampler: AnimationSampler = channel.getSampler()!;
  const input: TypedArray = sampler.getInput()!.getArray()!;
  const output: TypedArray = sampler.getOutput()!.getArray()!;
  const law: string = sampler.getInterpolation();
  const stride: number = law === "CUBICSPLINE" ? 3 : 1;
  const width: number = output.length / input.length / stride;
  const middle: number = law === "CUBICSPLINE" ? 1 : 0;
  let key: number = 0;
  while (key + 1 < input.length && input[key + 1]! <= seconds) ++key;
  if (seconds <= input[0]! || key + 1 === input.length || law === "STEP") return value(key, middle);
  const span: number = input[key + 1]! - input[key]!;
  const s: number = (seconds - input[key]!) / span;
  const a: number[] = value(key, middle);
  const b: number[] = value(key + 1, middle);
  if (law === "CUBICSPLINE") {
    const leave: number[] = value(key, 2);
    const arrive: number[] = value(key + 1, 0);
    const s2: number = s * s;
    const s3: number = s2 * s;
    return a.map((start: number, i: number): number =>
      (2 * s3 - 3 * s2 + 1) * start + (s3 - 2 * s2 + s) * span * leave[i]!
      + (3 * s2 - 2 * s3) * b[i]! + (s3 - s2) * span * arrive[i]!);
  }
  if (channel.getTargetPath() !== "rotation")
    return a.map((start: number, i: number): number => start + s * (b[i]! - start));
  let dot: number = a.reduce((sum: number, x: number, i: number): number => sum + x * b[i]!, 0);
  const sign: number = dot < 0 ? -1 : 1;
  dot *= sign;
  const angle: number = Math.acos(Math.min(1, dot));
  if (angle === 0) return a;
  const left: number = Math.sin((1 - s) * angle) / Math.sin(angle);
  const right: number = sign * Math.sin(s * angle) / Math.sin(angle);
  return a.map((start: number, i: number): number => left * start + right * b[i]!);

  function value(index: number, part: number): number[] {
    const offset: number = (stride * index + part) * width;
    return Array.from(output.subarray(offset, offset + width));
  }
}
