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
  const half: number = rope.thickness / 2000;
  if (rope.strands === 1) {
    const way: number = 2 * Math.PI * 1000 * along / rope.pitch;
    const place: number = Math.atan2(v, u);
    const turn: number = place + way * Math.cos(3 * place + uneven);
    const ring: number = half * Math.hypot(u, v) * (0.8 +
      0.2 * Math.sin(1.3 * way + 5 * place)) *
      (1 +
        0.14 * Math.sin(1.7 * way + uneven) +
        0.08 * Math.sin(4.1 * way + 2 * uneven));
    const bend: number = 0.3 * half * Math.sin(0.55 * way + uneven);
    return [ring * Math.cos(turn) + bend, ring * Math.sin(turn)];
  }
  const phase: number = 2 *
    Math.PI *
    (1000 * along / rope.pitch +
    strand / rope.strands);
  if (rope.strands === 2) {
    const own: number = 0.52 * half;
    return [
      0.48 * half * Math.cos(phase) + own * u,
      0.48 * half * Math.sin(phase) + own * v,
    ];
  }
  const own: number = half * 1.25 / rope.strands;
  return [
    (half - own) * Math.sin(phase) + own * u,
    0.75 * own * Math.sin(2 * phase) + 0.8 * own * v,
  ];
}
