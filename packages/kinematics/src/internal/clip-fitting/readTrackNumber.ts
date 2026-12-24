import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import { readNodeTrack } from "../clip/readNodeTrack";
import type { IClipNumber } from "./IClipNumber";

/** One number of a track at a second. Outside its keys the nearest one counts. */
export function readTrackNumber(
  { track, width, component }: IClipNumber,
  time: number,
): number {
  const { channel, times, values, interpolation } = track;
  if (channel.kind === "node" && channel.path !== "weights")
    return readNodeTrack(track, time, channel.path === "rotation" ? 4 : 3)[component]!;
  const stride: number = interpolation === "cubicspline" ? 3 * width : width;
  const first: number = component +
    (interpolation === "cubicspline" ? width : 0);
  let left: number = 0;
  let right: number = times.length - 1;
  while (left < right) {
    const middle: number = (left + right + 1) >>> 1;
    if (times[middle]! > time) right = middle - 1;
    else left = middle;
  }
  const value: number = values[left * stride + first]!;
  if (
    interpolation === "step" ||
    times[left]! >= time ||
    left === times.length - 1
  )
    return value;
  const seconds: number = times[left + 1]! - times[left]!;
  const next: number = values[(left + 1) * stride + first]!;
  if (interpolation === "linear")
    return value +
    ((next -
    value) *
    (time -
    times[left]!)) / seconds;
  const piece: Float64Array = new Float64Array(4);
  Cubic.writeCubicPiece(
    piece,
    0,
    seconds,
    value,
    values[left * stride + first + width]!,
    next,
    values[(left + 1) * stride + first - width]!,
  );
  return Cubic.cubicValue(piece, 0, time - times[left]!);
}
