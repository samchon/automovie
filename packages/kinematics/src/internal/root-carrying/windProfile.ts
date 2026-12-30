/**
 * C² 5-piece piecewise-cubic profiles for root flight-edge windups and angular-acceleration easing,
 * sharing the five uniform knots `k / 5` (`k = 0..5`) on `[0, 1]`.
 *
 * - `wind` (`u ∈ [0, 1]` from far end `0` to flight edge `1`):
 *   `way(0) = 0, speed(0) = 0, accel(0) = 0`, `way(2/3) = -16/81`, `way(1) = 0, speed(1) = 1, accel(1) = 0`.
 *   Peak acceleration is `550/117 ≈ 4.70` (lower than a single quintic's `5.77`), and because every
 *   segment is an exact cubic, Hermite fitting reproduces zero angular acceleration at the flight edge.
 * - `ease` (`v = 1 - u ∈ [0, 1]` from flight edge `0` to far end `1`):
 *   Exact same C² 5-piece profile as `easeLoads.ts`, adding unit angular acceleration at the flight edge
 *   with zero displacement and zero velocity change at both ends and zero acceleration at the far end.
 */
export function windProfile(u: number): {
  readonly way: number;
  readonly speed: number;
  readonly accel: number;
  readonly easeWay: number;
  readonly easeSpeed: number;
  readonly easeAccel: number;
} {
  const w = sampleTable(WIND, u);
  const e = sampleTable(EASE, 1 - u);
  return {
    way: w[0],
    speed: w[1],
    accel: w[2],
    easeWay: e[0],
    easeSpeed: e[1],
    easeAccel: e[2],
  };
}

/** Pieces of the shared uniform spline grid (`k / 5`). */
const PIECES: number = 5;

type KnotRow = readonly [way: number, speed: number, accel: number];

/** C² 5-piece cubic windup matching way(2/3) = -16/81, speed(1) = 1, accel(0) = accel(1) = 0. */
const WIND: readonly KnotRow[] = [
  [0, 0, 0],
  [-7 / 1170, -7 / 78, -35 / 39],
  [-104 / 1755, -62 / 117, -410 / 117],
  [-317 / 1755, -16 / 39, 550 / 117],
  [-296 / 1755, 62 / 117, 550 / 117],
  [0, 1, 0],
];

/** C² 5-piece cubic edge-acceleration ease: way = rate = 0 at both ends, accel(0) = 1, accel(1) = 0. */
const EASE: readonly KnotRow[] = [
  [0, 0, 1],
  [1 / 90, 1 / 15, -1 / 3],
  [4 / 225, 0, -1 / 3],
  [11 / 900, -1 / 20, -1 / 6],
  [1 / 450, -1 / 30, 1 / 3],
  [0, 0, 0],
];

function sampleTable(
  table: readonly KnotRow[],
  s: number,
): readonly [way: number, speed: number, accel: number] {
  if (s <= 0) return table[0]!;
  if (s >= 1) return table[PIECES]!;
  const piece: number = Math.min(PIECES - 1, Math.floor(s * PIECES));
  const [way0, speed0, accel0] = table[piece]!;
  const accel1: number = table[piece + 1]![2];
  const t: number = s - piece / PIECES;
  const slope: number = (accel1 - accel0) * PIECES;
  return [
    way0 + t * (speed0 + t * (accel0 / 2 + (t * slope) / 6)),
    speed0 + t * (accel0 + (t * slope) / 2),
    accel0 + t * slope,
  ];
}
