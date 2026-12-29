import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Read the front and back of one horizontal cut of the shoulder wall.
 * Keep the perimeter in column order. Each reversal starts another run
 * across the body, so a ray can meet the same wall several times.
 *
 * @param wall The points at this height in millimetres.
 * @param centre Depth of the humeral head.
 * @param steep Slope of the fall beyond the outside of the wall.
 */
export function prepareHumanShoulderCut(
  wall: readonly AutoMovieVector3Tuple[], centre: number, steep: number,
): (out: number, sign: 1 | -1) => number {
  if (!wall.length) return () => 0;
  const runs: { first: number; last: number; direction: number }[] = [];
  let first = 0;
  let direction = 0;
  let near = wall[0]![0];
  let far = near;
  let front = wall[0]![2] - centre;
  let back = front;
  let outerFront = front;
  let outerBack = back;
  let previous = near;
  for (let i = 1; i < wall.length; ++i) {
    const point = wall[i]!;
    const x = point[0];
    const z = point[2] - centre;
    if (x < near) {
      near = x;
      front = z;
      back = z;
    } else if (x === near) {
      front = Math.max(front, z);
      back = Math.min(back, z);
    }
    if (x > far) {
      far = x;
      outerFront = z;
      outerBack = z;
    } else if (x === far) {
      outerFront = Math.max(outerFront, z);
      outerBack = Math.min(outerBack, z);
    }
    if (x !== previous) {
      const next = x > previous ? 1 : -1;
      if (direction && next !== direction) {
        runs.push({ first, last: i - 1, direction });
        first = i - 1;
      }
      direction = next;
      previous = x;
    }
  }
  runs.push({ first, last: wall.length - 1, direction });

  // The two sides use opposite signs of the same Hermite tangent.
  // At a reversal each incident span uses its own secant.
  const slopes: number[] = [];
  function slope(i: number, secant: number): number {
    if (slopes[i] !== undefined) return slopes[i]!;
    const a = wall[i - 1];
    const b = wall[i]!;
    const c = wall[i + 1];
    if (!a || !c) return secant;
    const left = b[0] - a[0];
    const right = c[0] - b[0];
    if (left * right <= 0) return secant;
    const z = b[2] - centre;
    const before = (z - (a[2] - centre)) / left;
    const after = (c[2] - centre - z) / right;
    const w1 = 2 * Math.abs(right) + Math.abs(left);
    const w2 = Math.abs(right) + 2 * Math.abs(left);
    const tangent = before * after <= 0 ? 0 : (w1 + w2) / (w1 / before + w2 / after);
    slopes[i] = tangent;
    return tangent;
  }

  return (out, sign) => {
    if (out >= far) return (sign === 1 ? outerFront : -outerBack) - steep * (out - far);
    if (out <= near) return sign === 1 ? front : -back;
    let best = -Infinity;
    for (const run of runs) {
      const { last, direction: step } = run;
      let low = run.first;
      let high = last;
      if (step * (out - wall[low]![0]) < 0 || step * (out - wall[high]![0]) > 0) continue;
      // Find the first inclusive crossing, then read all spans tied there.
      while (high - low > 1) {
        const mid = (low + high) >>> 1;
        if (step * (wall[mid]![0] - out) < 0) low = mid;
        else high = mid;
      }
      for (let i = low; i < last; ++i) {
        const a = wall[i]!;
        const b = wall[i + 1]!;
        const az = a[2] - centre;
        const bz = b[2] - centre;
        const dx = b[0] - a[0];
        if (!dx) best = Math.max(best, sign * az, sign * bz);
        else {
          const t = (out - a[0]) / dx;
          const secant = (bz - az) / dx;
          const t2 = t * t;
          const t3 = t2 * t;
          const depth = (2 * t3 - 3 * t2 + 1) * az
            + (t3 - 2 * t2 + t) * dx * slope(i, secant)
            + (-2 * t3 + 3 * t2) * bz
            + (t3 - t2) * dx * slope(i + 1, secant);
          best = Math.max(best, sign * depth);
        }
        if (b[0] !== out) break;
      }
    }
    return best;
  };
}
