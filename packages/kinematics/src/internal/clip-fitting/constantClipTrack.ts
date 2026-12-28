import type { IAutoMovieTrack } from "@automovie/interface";

/** Equal ordinates suffice only if all incoming and outgoing cubic tangents vanish. */
export function constantClipTrack(track: IAutoMovieTrack): boolean {
  const { interpolation, times, values } = track;
  if (times.length <= 1) return true;
  const cubic = interpolation === "cubicspline";
  const stride = values.length / times.length;
  const width = cubic ? stride / 3 : stride;
  const base = cubic ? width : 0;
  for (let i = 0; i < times.length; ++i) {
    const key = i * stride + base;
    for (let j = 0; j < width; ++j) {
      if (i && values[key + j] !== values[base + j]) return false;
      if (cubic && ((i > 0 && values[key - width + j] !== 0) ||
          (i + 1 < times.length && values[key + width + j] !== 0))) return false;
    }
  }
  return true;
}
