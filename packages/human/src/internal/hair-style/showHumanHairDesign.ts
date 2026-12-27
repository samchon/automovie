import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

import type { IHumanHairRoots } from "../scalp-hair/IHumanHairRoots";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";
import { measureHumanHairPart } from "./measureHumanHairPart";

/**
 * Share of the scalp that shows beside each follicle under hair that lies.
 *
 * Hair leaves a part and a hairline to one side, so the first hairs lie bare
 * and each step inward adds those rooted before it. At two hairs per square
 * millimetre of 67 micrometres each, they lie once over the scalp after 7.5 mm. The
 * share that shows falls by e over half of that, since a covered hair's root can also
 * be its widest part and still hide. Gathered hair leaves the
 * hairline all round the head, and hair that falls covers it but in front. Hair
 * that spreads on its way to a tie opens gaps, so some of it is rooted everywhere.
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
  const parts: readonly (readonly AutoMovieVector3Tuple[])[] = design.parts.map(
    ({ points }) =>
      points.map((point: IAutoMovieHumanScalpPoint): AutoMovieVector3Tuple =>
        aimHumanScalpPoint(point, 1),
      ),
  );
  return (root: number): number => {
    const [x, y, z]: number[] = [0, 1, 2].map(
      (axis: number): number => roots.positions[3 * root + axis]! - centre[axis]!,
    );
    const size: number = AutoMovieGeometryMath.hypot(x!, y!, z!);
    let near: number = design.ties.length > 0 || x! > 0
      ? Math.max(0, roots.edges[root]!)
      : Infinity;
    for (const line of parts)
      near =
      Math.min(near, size * measureHumanHairPart(line, [x! / size, y! / size, z! / size]));
    return Math.max(
      design.ties.length > 0 ? SPREAD : 0,
      AutoMovieGeometryMath.exp(-near / FADE),
    );
  };
}

/** Way over which the hair covers its own roots, metres. */
const FADE: number = 0.00375;

/** Least share of gathered hair, which roots about half of it away from every edge. */
const SPREAD: number = 0.03;
