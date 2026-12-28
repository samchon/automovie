import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieClipMap } from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { findClipLink } from "./findClipLink";

/**
 * A root carrier's translation goes through a constant linear map. Differentiate
 * its normalized Hermite pieces directly, including at inserted contact keys.
 * A single authored rate serves each fitted key. Where the two sides differ,
 * use the longer incident piece, which magnifies a tangent error more.
 */
export function readCarrierTravel(
  map: IAutoMovieClipMap,
  links: readonly IClipLink[],
  frames: readonly IClipFrame[],
  scale: number,
): readonly Float64Array[] | undefined {
  const link = links[map.carrier === undefined ? 0 : findClipLink(links, map.carrier)]!;
  const track = link.translation;
  if (link.parent >= 0 || track?.interpolation !== "cubicspline" || track.times.length < 2) return undefined;
  const { times, values } = track;
  let key = 0;
  return frames.map(({ time }) => {
    while (key + 1 < times.length && times[key + 1]! <= time) ++key;
    if (time < times[0]! || time > times.at(-1)!) return new Float64Array(3);
    const start = times[key]!;
    const span = (times[key + 1] ?? start) - start;
    const base = 9 * key;
    const derivative = (axis: number): number => {
      const i = base + axis;
      if (time === start) {
        const previous = start - (times[key - 1] ?? start);
        return values[i + (previous > span ? 0 : 6)]!;
      }
      const u = (time - start) / span;
      const delta = values[i + 12]! - values[i + 3]!;
      return (6 * u * (1 - u) * delta) / span +
        (1 - u) * (1 - 3 * u) * values[i + 6]! + u * (3 * u - 2) * values[i + 9]!;
    };
    const v = V.scale(Q.rotateVector(map.place.turn, V.create(derivative(0), derivative(1), derivative(2))), scale);
    return Float64Array.of(v.x, v.y, v.z);
  });
}
