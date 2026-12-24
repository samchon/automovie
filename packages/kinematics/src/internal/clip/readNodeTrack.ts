import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as UnitStep,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTrack,
} from "@automovie/interface";

// three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// The incoming and outgoing tangents are derivatives in seconds.
export function readNodeTrack(
  track: IAutoMovieTrack,
  time: number,
  size: 3 | 4,
): number[] {
  const { times, values, interpolation } = track;
  const stride: number = interpolation === "cubicspline" ? 3 * size : size;
  let left: number = 0;
  let right: number = times.length - 1;
  while (left < right) {
    const i: number = (left + right + 1) >>> 1;
    if (times[i]! > time) right = i - 1;
    else left = i;
  }
  const start: number = times[left]!;
  const a: number = left * stride +
    (interpolation === "cubicspline" ? size : 0);
  const b: number = a + stride;
  if (interpolation === "step" || start >= time || left === times.length - 1)
    return values.slice(a, a + size);
  const duration: number = times[left + 1]! - start;
  const t: number = (time - start) / duration;
  if (interpolation === "linear" && size === 4) {
    const qa: IAutoMovieQuaternion = Q.normalize({
      x: values[a]!,
      y: values[a + 1]!,
      z: values[a + 2]!,
      w: values[a + 3]!,
    });
    const qb: IAutoMovieQuaternion = Q.normalize({
      x: values[b]!,
      y: values[b + 1]!,
      z: values[b + 2]!,
      w: values[b + 3]!,
    });
    const q: IAutoMovieQuaternion = Q.prepareSlerp(qa, qb)(t);
    return [q.x, q.y, q.z, q.w];
  }
  const out: number[] = new Array<number>(size);
  if (interpolation === "linear") {
    const oneMinusT: number = 1 - t;
    for (let i: number = 0; i < size; i++)
      out[i] = oneMinusT * values[a + i]! + t * values[b + i]!;
    return out;
  }
  const u: number = UnitStep.smoothstep(t);
  const oneMinusU: number = 1 - u;
  const oneMinusT: number = 1 - t;
  const outWeight: number = t * oneMinusT * oneMinusT;
  const inWeight: number = t * t * oneMinusT;
  for (let i: number = 0; i < size; i++)
    out[i] = oneMinusU * values[a + i]! + u * values[b + i]! +
      duration * (outWeight * values[a +
        size +
        i]! -
        inWeight * values[b - size +
        i]!);
  return out;
}
