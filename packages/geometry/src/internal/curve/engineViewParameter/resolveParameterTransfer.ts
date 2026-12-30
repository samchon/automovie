import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { sqrtMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";

/**
 * Resolve transfer derivatives from the maps before rounding either jet.
 *
 * Let S and T be the squares of the inverse speeds of the source and target.
 * The first derivative is sqrt(T/S), and the second is
 * (T' S - S' T) / (2 S sqrt(S)). On the common grid S and T have two
 * length factors, their derivatives one. Both quotients cancel all units.
 */
export function resolveParameterTransfer(
  source: IAutoMovieConstructionOutlineParameter,
  target: IAutoMovieConstructionOutlineParameter,
  station: number,
): [number, number] | null {
  const grid: bigint[] = finiteBinary64Grid([
    1, station,
    source.type === "root" ? source.pole : source.bottom,
    source.type === "root" ? source.pole : source.top,
    target.type === "root" ? target.pole : target.bottom,
    target.type === "root" ? target.pole : target.top,
  ]);
  function speed(map: IAutoMovieConstructionOutlineParameter, offset: number): [bigint, bigint] {
    const a: bigint = grid[1]! - grid[offset]!;
    const b: bigint = grid[offset + 1]! - grid[1]!;
    if (map.type === "angle") return [a * b, b - a];
    const slope: bigint = (map.end === "bottom" ? 4n : -4n) * grid[0]!;
    return [slope * a, slope];
  }
  const [s, ds] = speed(source, 2);
  const [t, dt] = speed(target, 4);
  if (s <= 0n || t < 0n) return null;
  const first: number = sqrtMotionKeyFraction({ numerator: t, denominator: s }, 0);
  const delta: bigint = dt * s - ds * t;
  const second: number = sqrtMotionKeyFraction({
    numerator: delta * delta,
    denominator: 4n * s * s * s,
  }, 0);
  // Only the final quotients need to fit the public pair.
  if (first === Infinity || second === Infinity) return null;
  return [first, delta < 0n ? -second : second];
}
