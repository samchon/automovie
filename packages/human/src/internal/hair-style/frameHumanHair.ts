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
  // Repeated samples have the tangent of the nearest preceding step.
  // At the root use the first distinct point, or up for a collapsed strand.
  let lastX: number = 0;
  let lastY: number = 1;
  let lastZ: number = 0;
  for (let k: number = 0; k < count; ++k) {
    const a: number = 3 * Math.max(0, k - 1);
    const b: number = 3 * Math.min(count - 1, k + 1);
    let tx: number = path[b]! - path[a]!;
    let ty: number = path[b + 1]! - path[a + 1]!;
    let tz: number = path[b + 2]! - path[a + 2]!;
    if (k === 0 && tx === 0 && ty === 0 && tz === 0) {
      for (let i: number = 6; i < path.length; i += 3) {
        tx = path[i]! - path[0]!;
        ty = path[i + 1]! - path[1]!;
        tz = path[i + 2]! - path[2]!;
        if (tx !== 0 || ty !== 0 || tz !== 0) break;
      }
    }
    const size: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
    if (size === 0) {
      tx = lastX;
      ty = lastY;
      tz = lastZ;
    } else {
      tx /= size;
      lastX = tx;
      ty /= size;
      lastY = ty;
      tz /= size;
      lastZ = tz;
    }
    if (k === 0) {
      // The first axis lies across the head, level.
      const flat: number = AutoMovieGeometryMath.hypot(path[0]!, path[2]!);
      ax = flat === 0 ? 1 : -path[2]! / flat;
      az = flat === 0 ? 0 : path[0]! / flat;
    }
    let dot: number = ax! * tx + ay! * ty + az! * tz;
    if (Math.abs(dot) > 0.99) {
      ax = Math.abs(ty) > 0.99 ? 1 : 0;
      ay = 1 - ax;
      az = 0;
      dot = ax === 1 ? tx : ty;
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
