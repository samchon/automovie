import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieTrack } from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";

/**
 * The cubics of a track over a part of the recording in which it has no key, four coefficients for each number.
 *
 * They run over the part from 0 to 1, so no part is too short for them. A step, and what lies outside of the keys, stands.
 * A linear rotation goes along its chord to the nearer one of both signs.
 *
 * @returns With `arc`, the cosine between the four numbers of both keys and the share of the way between these that lies in
 *   the part, or `null` where the track is not linear there.
 */
export function cutClipTrack(
  { times, values, interpolation, channel }: IAutoMovieTrack,
  start: number,
  end: number,
): ICurveStretch & { readonly arc: { readonly cosine: number; readonly share: number } | null } {
  const isCubic: boolean = interpolation === "cubicspline";
  const stride: number = values.length / times.length;
  const width: number = isCubic ? stride / 3 : stride;
  const coefficients: Float64Array = new Float64Array(4 * width);
  let next: number = 0;
  let above: number = times.length;
  while (next < above) {
    const middle: number = (next + above) >>> 1;
    if (times[middle]! <= start) next = middle + 1;
    else above = middle;
  }
  const valueAt = (key: number): number => key * stride + (isCubic ? width : 0);
  if (next === 0 || next === times.length || interpolation === "step") {
    const from: number = valueAt(Math.max(0, next - 1));
    for (let c: number = 0; c < width; ++c) coefficients[4 * c] = values[from + c]!;
    return { coefficients, seconds: 1, arc: null };
  }
  const [from, to]: readonly [number, number] = [valueAt(next - 1), valueAt(next)];
  const span: number = times[next]! - times[next - 1]!;
  const since: number = (start - times[next - 1]!) / span;
  const share: number = (end - start) / span;
  if (isCubic) {
    const whole: Float64Array = new Float64Array(4);
    for (let c: number = 0; c < width; ++c) {
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        whole, 0, 1, values[from + c]!, values[from + width + c]! * span, values[to + c]!, values[to - width + c]! * span,
      );
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, 4 * c, whole, 0, since);
      for (let order: number = 1, factor: number = share; order < 4; ++order, factor *= share)
        coefficients[4 * c + order]! *= factor;
    }
    return { coefficients, seconds: 1, arc: null };
  }
  let dot: number = 1;
  if (channel.kind === "node" && channel.path === "rotation") {
    dot = 0;
    for (let c: number = 0; c < width; ++c) dot += values[from + c]! * values[to + c]!;
  }
  const sign: number = dot < 0 ? -1 : 1;
  for (let c: number = 0; c < width; ++c) {
    const way: number = sign * values[to + c]! - values[from + c]!;
    coefficients[4 * c] = values[from + c]! + way * since;
    coefficients[4 * c + 1] = way * share;
  }
  return { coefficients, seconds: 1, arc: { cosine: Math.min(1, Math.abs(dot)), share } };
}
