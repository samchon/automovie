import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveVariation } from "../least-work/curveVariation";
import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { stretchesOver } from "./stretchesOver";

const RADIAN: number = Math.PI / 180;

/**
 * Bound how fast each link moves against its carrier between two seconds: speed and
 * acceleration of its slides in metres, and `o` and `o'` of its turns in radians.
 *
 * The second derivative of the link's rotation is at most `o' + o²`. For a swing `o'` alone
 * is no bound of the turning acceleration. Axes that act one after the other add.
 *
 * @param out Four numbers for each link, all of them written.
 */
export function bendLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <=
    to) === false)
    throw new RangeError(`The speeds from ${from} to ${to} s were asked, whose end lies before its begin.`);
  out.fill(0);
  for (const body of bodies) {
    const { rig, first, coordinates, parted } = body;
    for (const [number, link] of rig.links.entries()) {
      const at: number = 4 * (first + number);
      const root = number === 0 ? body : parted.get(number);
      if (root) {
        out.set(greatest(root.place, from, to, ratesOf), at);
        out.set(greatest(root.attitude, from, to, turnOf), at + 2);
        continue;
      }
      let swing: Pair = [0, 0];
      for (
        let coordinate: number = link.first;
        coordinate < link.first + link.count;
        ++coordinate
      ) {
        const track: ICurveTrack | null = coordinates[coordinate] ?? null;
        const { motion } = rig.coordinates[coordinate]!;
        let [speed, bend]: Pair = track
          ? greatest(track, from, to, ratesOf)
          : [0, 0];
        if (motion === "swing-x") {
          swing = [speed, bend];
          continue;
        }
        // Both parts of a swing are one rotation vector.
        if (motion === "swing-y")
          [speed, bend] = [AutoMovieGeometryMath.hypot(speed, swing[0]), AutoMovieGeometryMath.hypot(bend, swing[1])];
        const [begin, unit]: readonly [number, number] = motion === "slide"
          ? [at, 1]
          : [at + 2, RADIAN];
        out[begin]! += unit * speed;
        out[begin + 1]! += unit * bend;
      }
    }
  }
}

/** A greatest speed and what bounds the second derivative beside its square. */
type Pair = readonly [number, number];

/** The greatest pair over all parts of a track between two seconds. */
function greatest(
  track: ICurveTrack,
  from: number,
  to: number,
  read: (stretch: ICurveStretch) => Pair,
): Pair {
  return stretchesOver(track, from, to).map(read).reduce(
    (a, b): Pair => [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
    [0, 0],
  );
}

function ratesOf(stretch: ICurveStretch): Pair {
  const row: Float64Array = curveVariation(stretch);
  return [row[1]!, row[2]!];
}

/**
 * With `p` the four numbers, the turning velocity is `w = 2 vec(p̄ p')/|p|²`, so its rate is
 * `2 vec(p̄ p'')/|p|² - 2 w (p · p')/|p|²`. As `|p'_across| |p'_along|` is at most `|p'|²/2`,
 * greatest lengths `N1` and `N2` of the rates and a least length `m` of `p` give
 * `2 N1/m` and `2 N2/m + 2 N1²/m²`.
 */
function turnOf(stretch: ICurveStretch): Pair {
  const turn: number = attitudeVariation(stretch)[1]!;
  if (turn === Infinity) return [Infinity, Infinity];
  const row: Float64Array = curveVariation(stretch);
  const [length, first, second]: readonly [number, number, number] = [
    row[0]!,
    row[1]!,
    row[2]!,
  ];
  // Where the numbers stand still at one second alone, their length is the least one.
  return [
    turn,
    (first > 0 ? (turn * second) / first : (2 * second) / length) + (turn * turn) / 2,
  ];
}
