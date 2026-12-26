import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHairRope } from "@automovie/interface";

/**
 * Place of one hair across a rope.
 *
 * @reference arXiv 2506.23072, equation 1: strand `i` of a braid of three runs
 *   through `a sin(t + 2 pi i / 3)` and `b sin(2 (t + 2 pi i / 3))`. More
 *   strands take the same curve at their own share of the turn.
 *
 * The hair of a loc is felted and not laid in order. Each winds about the
 * middle at its own rate, some one way and some the other, and the loc is uneven
 * along its way.
 *
 * @param rope Rope.
 * @param strand Index of the hair's strand.
 * @param u Place of the hair in its strand, across, within the unit disc.
 * @param v Place in its strand, out of the rope's plane.
 * @param along Way along the rope, metres.
 * @param uneven Phase at which the unevenness of a loc starts, radians.
 * @returns Two offsets across the rope, metres.
 */
export function plaitHumanHair(
  rope: IAutoMovieHumanHairRope,
  strand: number,
  u: number,
  v: number,
  along: number,
  uneven: number,
): readonly [number, number] {
  const { atan2, cos, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const half: number = rope.thickness / 2000;
  if (rope.strands === 1) {
    const way: number = 2 * Math.PI * 1000 * along / rope.pitch;
    const place: number = atan2(v, u);
    const turn: number = place + way * cos(3 * place + uneven);
    const ring: number = half * hypot(u, v) * (0.8 +
      0.2 * sin(1.3 * way + 5 * place)) *
      (1 +
        0.14 * sin(1.7 * way + uneven) +
        0.08 * sin(4.1 * way + 2 * uneven));
    const bend: number = 0.3 * half * sin(0.55 * way + uneven);
    return [ring * cos(turn) + bend, ring * sin(turn)];
  }
  const phase: number = 2 *
    Math.PI *
    (1000 * along / rope.pitch +
    strand / rope.strands);
  if (rope.strands === 2) {
    const own: number = 0.52 * half;
    return [
      0.48 * half * cos(phase) + own * u,
      0.48 * half * sin(phase) + own * v,
    ];
  }
  const own: number = half * 1.25 / rope.strands;
  return [
    (half - own) * sin(phase) + own * u,
    0.75 * own * sin(2 * phase) + 0.8 * own * v,
  ];
}
