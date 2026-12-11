import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortCurve,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/**
 * The chart points of a port's collar rings on its host
 * (`IAutoMovieConstructionPort.collar`).
 *
 * Each ring point lies on the host along the chart line from its column whose
 * tangent image is the plane's direction square to the curve and away from it,
 * at the ring's distance from the column: Newton's method on the chord's length
 * along that line, from the previous ring. A host curving away from its tangent
 * plane, as the lips rolling into their contact line, would set a ring stepped
 * along the plane alone 9% too far out. The direction is oriented outward by the
 * curve's chart normal, which the base ellipse's inward direction points
 * against wherever the curve runs: the inward direction itself lies nearly along
 * a slit's curve, where its sign against the plane's normal falls to rounding.
 *
 * @param host The host read in the port's chart.
 * @param curve The port curve, one column per address.
 * @param widths The rings' distances, mm, increasing.
 * @returns Per ring, each column's chart point, `[station mm, phase rad]`.
 */
export function collarConstructionPortRings(
  host: IAutoMovieSolidSurface,
  curve: IAutoMovieConstructionPortCurve.ICurve,
  widths: readonly number[],
): IAutoMovieResult<[number, number][][]> {
  const n: number = curve.addresses.length;
  const rings: [number, number][][] = widths.map((): [number, number][] => []);
  for (let k: number = 0; k < n; ++k) {
    const [s, p]: [number, number] = curve.addresses[k]!;
    const jet: IAutoMovieSolidSurface.IJet = host.jet(s, p);
    const [ts, tp]: [number, number] = curve.at((2 * Math.PI * k) / n).first;
    const [is, ip]: [number, number] = curve.inward[k]!;
    const away: 1 | -1 = tp * is - ts * ip > 0 ? -1 : 1;
    const tangent: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [ts, jet.u],
      [tp, jet.v],
    ]);
    const outward: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [away * tp, jet.u],
      [-away * ts, jet.v],
    ]);
    const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      AutoMovieEngineSolidVector.cross(jet.u, jet.v),
      tangent,
    );
    const square: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.scale(
        normal,
        AutoMovieEngineSolidVector.dot(normal, outward) < 0 ? -1 : 1,
      ),
    );
    const e: number = AutoMovieEngineSolidVector.dot(jet.u, jet.u);
    const f: number = AutoMovieEngineSolidVector.dot(jet.u, jet.v);
    const g: number = AutoMovieEngineSolidVector.dot(jet.v, jet.v);
    const det: number = e * g - f * f;
    if (square === null || !(det > 0))
      return {
        success: false,
        reason: `collar column ${k}: the host's tangent plane or the curve's tangent is degenerate`,
      };
    const bu: number = AutoMovieEngineSolidVector.dot(square, jet.u);
    const bv: number = AutoMovieEngineSolidVector.dot(square, jet.v);
    const du: number = (g * bu - f * bv) / det;
    const dv: number = (e * bv - f * bu) / det;
    // The chord from the column at chart step t along the line and its rate, to a billionth of the distance in at most 32 steps.
    let t: number = 0;
    for (let r: number = 0; r < widths.length; ++r) {
      const w: number = widths[r]!;
      t += w - (r === 0 ? 0 : widths[r - 1]!);
      let solved: boolean = false;
      for (let i: number = 0; i < 32 && !solved; ++i) {
        const at: IAutoMovieSolidSurface.IJet = host.jet(s + t * du, p + t * dv);
        const chord: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(at.p, jet.p);
        const length: number = AutoMovieEngineSolidVector.norm(chord);
        const rate: number =
          AutoMovieEngineSolidVector.dot(
            chord,
            AutoMovieEngineSolidVector.combine([
              [du, at.u],
              [dv, at.v],
            ]),
          ) / length;
        if (!(rate > 0)) break;
        const change: number = (length - w) / rate;
        t -= change;
        solved = Math.abs(change) <= 1e-9 * w;
      }
      if (!solved || !(t > 0))
        return {
          success: false,
          reason: `collar column ${k}: no point on the host stands ${w} mm out square to the curve`,
        };
      rings[r]!.push([s + t * du, p + t * dv]);
    }
  }
  return { success: true, value: rings };
}
