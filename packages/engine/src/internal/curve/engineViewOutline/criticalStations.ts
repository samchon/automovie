import type { IAutoMovieViewOutline } from "@automovie/interface";
import { AutoMovieEngineViewHermite } from "../../../geometry/AutoMovieEngineViewHermite";
import { AutoMovieEngineViewParameter } from "../../../geometry/AutoMovieEngineViewParameter";

/**
 * Isolated interior zero-slope stations of source spans, with every named knot.
 *
 * Constant spans have no isolated roots. Source parameters are inverted
 * analytically.
 */
export function criticalStations(
  outline: IAutoMovieViewOutline.IOutline,
): number[] {
  if (outline.hermite !== undefined)
    return AutoMovieEngineViewHermite.critical(outline.hermite).map(
      (x: number): number =>
        AutoMovieEngineViewParameter.station(outline.parameter, x),
    );
  const { xs, ys, curvatures } = outline.spline;
  const stations: number[] = [];
  for (let i: number = 0; i + 1 < xs.length; i++) {
    const h: number = xs[i + 1]! - xs[i]!;
    const raw: [number, number, number] = [
      (h * (curvatures[i + 1]! - curvatures[i]!)) / 2,
      h * curvatures[i]!,
      (ys[i + 1]! - ys[i]!) / h -
        (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6,
    ];
    const scale: number = Math.max(...raw.map(Math.abs));
    if (scale === 0) continue;
    const [a, b, c]: number[] = raw.map((x: number): number => x / scale);
    const roots: number[] = [];
    if (a === 0) {
      if (b !== 0) roots.push(-c! / b!);
    } else {
      const discriminant: number = b! * b! - 4 * a! * c!;
      if (discriminant < 0) continue;
      const q: number =
        -(b! + (b! < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2;
      if (q === 0) roots.push(-b! / (2 * a!));
      else roots.push(q / a!, c! / q);
    }
    for (const root of roots)
      if (root > 0 && root < 1) {
        const x: number = xs[i]! + root * h;
        const s: number = AutoMovieEngineViewParameter.station(
          outline.parameter,
          x,
        );
        stations.push(s);
      }
  }
  return [...new Set(stations)].sort((a: number, b: number): number => a - b);
}
