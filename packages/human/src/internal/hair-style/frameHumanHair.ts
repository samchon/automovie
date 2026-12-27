import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Carry two axes along a line without twist.
 *
 * @param path Points of the line.
 * @returns Six numbers a point: two unit axes across the line.
 */
export function frameHumanHair(path: Float64Array): Float64Array {
  const count: number = path.length / 3;
  const frames: Float64Array = new Float64Array(6 * count);
  let [ax, ay, az]: number[] = [0, 0, 0];
  for (let k: number = 0; k < count; ++k) {
    const a: number = 3 * Math.max(0, k - 1);
    const b: number = 3 * Math.min(count - 1, k + 1);
    let tx: number = path[b]! - path[a]!;
    let ty: number = path[b + 1]! - path[a + 1]!;
    let tz: number = path[b + 2]! - path[a + 2]!;
    const size: number = AutoMovieGeometryMath.hypot(tx, ty, tz) || 1;
    tx /= size;
    ty /= size;
    tz /= size;
    if (k === 0) {
      // The first axis lies across the head, level.
      const flat: number = AutoMovieGeometryMath.hypot(path[0]!, path[2]!) || 1;
      ax = -path[2]! / flat;
      az = path[0]! / flat;
    }
    let dot: number = ax! * tx + ay! * ty + az! * tz;
    if (Math.abs(dot) > 0.99) {
      ax = 0;
      ay = 1;
      az = 0;
      dot = ty;
    }
    ax! -= dot * tx;
    ay! -= dot * ty;
    az! -= dot * tz;
    const across: number = AutoMovieGeometryMath.hypot(ax!, ay!, az!) || 1;
    ax! /= across;
    ay! /= across;
    az! /= across;
    frames.set(
      [
        ax!,
        ay!,
        az!,
        ty * az! - tz * ay!,
        tz * ax! - tx * az!,
        tx * ay! - ty * ax!,
      ],
      6 * k,
    );
  }
  return frames;
}
