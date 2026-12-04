import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

import { controls } from "./controls";

export function assemble(
  count: number,
  guides: readonly IAutoMovieHumanSeamKnot.IGuide[],
  sectors: readonly IAutoMovieHumanSeamKnot.ISector[],
): number[] {
  if (guides.length === 0 || sectors.length !== guides.length)
    throw new Error("A section needs one sector after every guide");
  const h: number = (2 * Math.PI) / count;
  const points: (number[] | null)[] = new Array<number[] | null>(count).fill(
    null,
  );
  guides.forEach((g: IAutoMovieHumanSeamKnot.IGuide, j: number): void => {
    const next: IAutoMovieHumanSeamKnot.IGuide =
      guides[(j + 1) % guides.length]!;
    const spans: number = (next.knot - g.knot + count) % count || count;
    if (g.knot < 0 || g.knot >= count)
      throw new Error(`Guide knot ${g.knot} is not a knot of ${count}`);
    if (j + 1 < guides.length && next.knot <= g.knot)
      throw new Error("Guides must be ordered by knot");
    if (spans < 4)
      throw new Error(
        `Sector ${sectors[j]!.name} has ${spans} spans; a sector needs four`,
      );

    // The guide's three control points carry its copied jet exactly.
    const [p, d1, d2] = AutoMovieHumanSeam.adopt(
      g.jet,
      g.speed,
      g.acceleration ?? 0,
    );
    const [before, at, after] = controls([p, d1, d2], h);
    points[(g.knot - 1 + count) % count] = before;
    points[g.knot] = at;
    points[(g.knot + 1) % count] = after;

    // The sector's own knots take their control points from its curve.
    for (let i: number = 2; i <= spans - 2; i++) {
      const k: number = (g.knot + i) % count;
      const [q, , q2] = sectors[j]!.jet((2 * Math.PI * k) / count);
      points[k] = q.map(
        (v: number, c: number): number => v - (h * h * q2[c]!) / 6,
      );
    }
  });
  const xs: number[] = points.map((p: number[] | null): number => p![0]!);
  const zs: number[] = points.map((p: number[] | null): number => p![1]!);
  return [...xs, ...zs];
}
