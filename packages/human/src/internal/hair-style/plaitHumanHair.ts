import type { IAutoMovieHumanHairRope } from "@automovie/interface";

/**
 * Place of one hair across a rope.
 *
 * @reference arXiv 2506.23072, equation 1: strand `i` of a braid of three runs
 *   through `a sin(t + 2 pi i / 3)` and `b sin(2 (t + 2 pi i / 3))`. More
 *   strands take the same curve at their own share of the turn.
 *
 * @param rope Rope.
 * @param strand Index of the hair's strand.
 * @param u Place of the hair in its strand, across, within the unit disc.
 * @param v Place in its strand, out of the rope's plane.
 * @param along Way along the rope, metres.
 * @returns Two offsets across the rope, metres.
 */
export function plaitHumanHair(
  rope: IAutoMovieHumanHairRope,
  strand: number,
  u: number,
  v: number,
  along: number,
): readonly [number, number] {
  const half: number = rope.thickness / 2000;
  if (rope.strands === 1) return [half * u, half * v];
  const phase: number = 2 * Math.PI * (1000 * along / rope.pitch + strand / rope.strands);
  if (rope.strands === 2) {
    const own: number = 0.52 * half;
    return [0.48 * half * Math.cos(phase) + own * u, 0.48 * half * Math.sin(phase) + own * v];
  }
  const own: number = half * 1.25 / rope.strands;
  return [(half - own) * Math.sin(phase) + own * u, 0.75 * own * Math.sin(2 * phase) + 0.8 * own * v];
}
