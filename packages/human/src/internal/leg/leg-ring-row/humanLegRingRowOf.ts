import { AutoMovieCoreMath, AutoMovieCoreMatrix3 } from "@automovie/core";
import type {
  IAutoMovieHumanChordArc,
  IAutoMovieHumanLegRingRow,
  IAutoMoviePolarSector,
} from "@automovie/interface";

import { humanChordArcJet } from "../../loft-curves/chord-arc/humanChordArcJet";
import { humanPolarSectionRadius } from "../../loft-curves/polar-section/humanPolarSectionRadius";
import { humanGuidePublish } from "../../loft-sampling/guide-publish/humanGuidePublish";
import { HUMAN_LEG_GUIDES_ANGLES } from "../leg-guides/HUMAN_LEG_GUIDES_ANGLES";
import { humanLegHullGirth } from "../leg-hull/humanLegHullGirth";
import { HUMAN_LEG_RING_ROW_HALF_WINDOW } from "./HUMAN_LEG_RING_ROW_HALF_WINDOW";
import { HUMAN_LEG_RING_ROW_SAMPLES } from "./HUMAN_LEG_RING_ROW_SAMPLES";

/**
 * The row of a ring.
 *
 * @param ring The ring in the section chart about the centre line, `[x, z]`
 *   mm, closed, counter-clockwise or not.
 * @returns The guides, the fullness and the girth.
 */
export function humanLegRingRowOf(
  ring: IAutoMovieHumanLegRingRow.OfRing,
): IAutoMovieHumanLegRingRow.IRow {
  const girth: number = humanLegHullGirth(ring);
  const unit: number = girth / (2 * Math.PI);
  function radius(t: number): number {
    return humanPolarSectionRadius(ring, [0, 0], t) / unit;
  }

  // Each guide: a quadratic in the angle offset by least squares over the
  // window, r = a + b d + c d^2, so rho = a, rho' = b, rho'' = 2 c.
  const guides: IAutoMoviePolarSector.IGuide[] =
    HUMAN_LEG_GUIDES_ANGLES.map(
      (angle: number): IAutoMoviePolarSector.IGuide => {
        const d: number[] = Array.from(
          { length: HUMAN_LEG_RING_ROW_SAMPLES },
          (_: unknown, i: number): number =>
            -HUMAN_LEG_RING_ROW_HALF_WINDOW + (2 * HUMAN_LEG_RING_ROW_HALF_WINDOW * i) / (HUMAN_LEG_RING_ROW_SAMPLES - 1),
        );
        const r: number[] = d.map((x: number): number => radius(angle + x));
        const [a, b, c]: [number, number, number] = quadratic(d, r);
        return { angle, value: a, slope: b, curvature: 2 * c };
      },
    );

  // Each sector: the ring's offset from the bare arc at its middle.
  const ends: IAutoMovieHumanChordArc.IEnd[] = guides.map(
    (g: IAutoMoviePolarSector.IGuide): IAutoMovieHumanChordArc.IEnd =>
      humanGuidePublish(g),
  );
  const fullness: number[] = ends.map(
    (a: IAutoMovieHumanChordArc.IEnd, j: number): number => {
      const b: IAutoMovieHumanChordArc.IEnd = ends[(j + 1) % ends.length]!;
      const p: number[] = humanChordArcJet(a, b, 0, 0.5)[0];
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

/**
 * Least-squares `[a, b, c]` of `y = a + b x + c x^2` (normal equations,
 * Cramer's rule).
 */
function quadratic(
  x: readonly number[],
  y: readonly number[],
): [number, number, number] {
  const s: number[] = [0, 1, 2, 3, 4].map((k: number): number =>
    x.reduce(
      (sum: number, v: number): number => sum + AutoMovieCoreMath.pow(v, k),
      0,
    ),
  );
  const t: number[] = [0, 1, 2].map((k: number): number =>
    x.reduce(
      (sum: number, v: number, i: number): number => sum + AutoMovieCoreMath.pow(v, k) * y[i]!,
      0,
    ),
  );
  const m: number[][] = [
    [s[0]!, s[1]!, s[2]!],
    [s[1]!, s[2]!, s[3]!],
    [s[2]!, s[3]!, s[4]!],
  ];
  const d: number = AutoMovieCoreMatrix3.determinantOfRows(m);
  function solve(k: number): number {
    return (
      AutoMovieCoreMatrix3.determinantOfRows(
        m.map((row: number[], i: number): number[] =>
          row.map((v: number, j: number): number => (j === k ? t[i]! : v)),
        ),
      ) / d
    );
  }
  return [solve(0), solve(1), solve(2)];
}
