import type { AutoMovieVector3Tuple, IAutoMovieHumanHairDesign, IAutoMovieHumanScalpPoint } from "@automovie/interface";

import type { IHumanHairRoots } from "../scalp-hair/IHumanHairRoots";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";

/**
 * Share of the scalp that shows beside each follicle under hair that lies.
 *
 * Hair leaves a part and a hairline to one side, so the first hairs lie bare
 * and each step inward adds those rooted before it. The share falls by e over
 * the same way as `showHumanScalp` gives a middle part. Gathered hair leaves the
 * hairline all round the head, and hair that falls covers it but in front.
 *
 * @param design Style whose hair lies.
 * @param roots Follicles of the scalp.
 * @param centre Middle of the head, figure metres.
 */
export function showHumanHairDesign(
  design: IAutoMovieHumanHairDesign,
  roots: IHumanHairRoots,
  centre: AutoMovieVector3Tuple,
): (root: number) => number {
  const parts: readonly (readonly AutoMovieVector3Tuple[])[] = design.parts.map(({ points }) =>
    points.map((point: IAutoMovieHumanScalpPoint): AutoMovieVector3Tuple => aimHumanScalpPoint(point, 1)));
  return (root: number): number => {
    const [x, y, z]: number[] = [0, 1, 2].map((axis: number): number => roots.positions[3 * root + axis]! - centre[axis]!);
    const size: number = Math.hypot(x!, y!, z!);
    let near: number = design.ties.length > 0 || x! > 0 ? Math.max(0, roots.edges[root]!) : Infinity;
    for (const line of parts)
      for (let i: number = 1; i < line.length; ++i)
        near = Math.min(near, size * reach([x! / size, y! / size, z! / size], line[i - 1]!, line[i]!));
    return Math.exp(-near / FADE);
  };
}

/** Distance of a point from the chord between two others. */
function reach(at: AutoMovieVector3Tuple, from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): number {
  const way: number[] = to.map((value: number, axis: number): number => value - from[axis]!);
  const square: number = way.reduce((sum: number, value: number): number => sum + value * value, 0);
  const dot: number = way.reduce((sum: number, value: number, axis: number): number => sum + value * (at[axis]! - from[axis]!), 0);
  const t: number = square === 0 ? 0 : Math.min(1, Math.max(0, dot / square));
  return Math.hypot(...way.map((value: number, axis: number): number => at[axis]! - from[axis]! - t * value));
}

/** Way over which the hair covers its own roots, metres. */
const FADE: number = 0.00375;
