import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieTrack } from "@automovie/interface";

/** A normalized rotation also stays fixed when all its Bézier controls
 * lie on the same positive ray. Raw scalar channels still require equality. */
export function constantClipTrack(track: IAutoMovieTrack): boolean {
  const { interpolation, times, values } = track;
  if (times.length <= 1) return true;
  const cubic = interpolation === "cubicspline";
  const stride = values.length / times.length;
  const width = cubic ? stride / 3 : stride;
  const base = cubic ? width : 0;
  const rotation = cubic && track.channel.kind === "node" && track.channel.path === "rotation";
  const fixed = (key: number, side: -1 | 1): boolean => {
    const at = key + side * width;
    let pivot = -1;
    for (let j = 0; j < width; ++j) {
      if (values[at + j] === 0) continue;
      if (!rotation || side * Math.sign(values[at + j]!) * Math.sign(values[key + j]!) <= 0) return false;
      pivot = j;
    }
    if (pivot < 0) return true;
    for (let j = 0; j < width; ++j) {
      if (j === pivot) continue;
      if (AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
        [values[key + j]!, values[at + pivot]!], [-values[at + j]!, values[key + pivot]!],
      ]) !== 0) return false;
    }
    return true;
  };
  for (let i = 0; i < times.length; ++i) {
    const key = i * stride + base;
    for (let j = 0; j < width; ++j) {
      if (i && values[key + j] !== values[base + j]) return false;
    }
    if (cubic && ((i > 0 && !fixed(key, -1)) || (i + 1 < times.length && !fixed(key, 1)))) return false;
  }
  return true;
}
