import { AutoMovieEngineMatrix3 } from "@automovie/engine";
import type { IAutoMovieHumanChordArc, IAutoMovieHumanLegRingRow, IAutoMoviePolarSector } from "@automovie/interface";
import { AutoMovieHumanChordArc } from "../../../lofting/AutoMovieHumanChordArc";
import { AutoMovieHumanGuidePublish } from "../../../lofting/AutoMovieHumanGuidePublish";
import { AutoMovieHumanPolarSection } from "../../../lofting/AutoMovieHumanPolarSection";
import { AutoMovieHumanLegGuides } from "../../../generation/AutoMovieHumanLegGuides";
import { AutoMovieHumanLegHull } from "../../../generation/AutoMovieHumanLegHull";

import { HALF_WINDOW } from "./HALF_WINDOW";
import { SAMPLES } from "./SAMPLES";

export function of(
  ring: IAutoMovieHumanLegRingRow.OfRing,
): IAutoMovieHumanLegRingRow.IRow {
  const girth: number = AutoMovieHumanLegHull.girth(ring);
  const unit: number = girth / (2 * Math.PI);
  function radius(t: number): number {
    return AutoMovieHumanPolarSection.radius(ring, [0, 0], t) / unit;
  }

  // Each guide: a quadratic in the angle offset by least squares over the
  // window, r = a + b d + c d^2, so rho = a, rho' = b, rho'' = 2 c.
  const guides: IAutoMoviePolarSector.IGuide[] =
    AutoMovieHumanLegGuides.ANGLES.map(
      (angle: number): IAutoMoviePolarSector.IGuide => {
        const d: number[] = Array.from(
          { length: SAMPLES },
          (_: unknown, i: number): number =>
            -HALF_WINDOW + (2 * HALF_WINDOW * i) / (SAMPLES - 1),
        );
        const r: number[] = d.map((x: number): number => radius(angle + x));
        const [a, b, c]: [number, number, number] = quadratic(d, r);
        return { angle, value: a, slope: b, curvature: 2 * c };
      },
    );

  // Each sector: the ring's offset from the bare arc at its middle.
  const ends: IAutoMovieHumanChordArc.IEnd[] = guides.map(
    (g: IAutoMoviePolarSector.IGuide): IAutoMovieHumanChordArc.IEnd =>
      AutoMovieHumanGuidePublish.publish(g),
  );
  const fullness: number[] = ends.map(
    (a: IAutoMovieHumanChordArc.IEnd, j: number): number => {
      const b: IAutoMovieHumanChordArc.IEnd = ends[(j + 1) % ends.length]!;
      const p: number[] = AutoMovieHumanChordArc.jet(a, b, 0, 0.5)[0];
      const c: number[] = [
        b.point[0]! - a.point[0]!,
        b.point[1]! - a.point[1]!,
      ];
      const length: number = Math.hypot(c[0]!, c[1]!);
      const outward: number[] = [c[1]! / length, -c[0]! / length];
      const phi: number = Math.atan2(p[1]!, p[0]!);
      const q: number[] = [
        radius(phi) * Math.cos(phi),
        radius(phi) * Math.sin(phi),
      ];
      return (q[0]! - p[0]!) * outward[0]! + (q[1]! - p[1]!) * outward[1]!;
    },
  );
  return { shape: { guides, fullness }, girth };
}

/*
 * Least-squares `[a, b, c]` of `y = a + b x + c x^2` (normal equations,
 * Cramer's rule).
 */
function quadratic(
  x: readonly number[],
  y: readonly number[],
): [number, number, number] {
  const s: number[] = [0, 1, 2, 3, 4].map((k: number): number =>
    x.reduce((sum: number, v: number): number => sum + v ** k, 0),
  );
  const t: number[] = [0, 1, 2].map((k: number): number =>
    x.reduce(
      (sum: number, v: number, i: number): number => sum + v ** k * y[i]!,
      0,
    ),
  );
  const m: number[][] = [
    [s[0]!, s[1]!, s[2]!],
    [s[1]!, s[2]!, s[3]!],
    [s[2]!, s[3]!, s[4]!],
  ];
  const d: number = AutoMovieEngineMatrix3.determinantOfRows(m);
  function solve(k: number): number {
    return (
      AutoMovieEngineMatrix3.determinantOfRows(
        m.map((row: number[], i: number): number[] =>
          row.map((v: number, j: number): number => (j === k ? t[i]! : v)),
        ),
      ) / d
    );
  }
  return [solve(0), solve(1), solve(2)];
}
