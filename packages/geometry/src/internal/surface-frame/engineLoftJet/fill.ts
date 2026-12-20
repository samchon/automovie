import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import type { IControls } from "./IControls";
import type { ILift } from "./ILift";
import type { IStation } from "./IStation";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;

/** Fill the periodic support SplineCurve.jet reads at phase `t`. */
export function fill(station: IStation, n: number, t: number): void {
  const controls: IControls | null = station.controls;
  if (station.filled === undefined || controls === null) return;
  const u: number = positiveModulo(t / (2 * Math.PI), 1) * n;
  const i: number = Math.min(n - 1, Math.floor(u));
  const orderCount: number = controls.weights.length;
  for (let offset: number = -1; offset <= 2; offset++) {
    const j: number = (i + offset + n) % n;
    if (station.filled[j] === 1) continue;
    for (let order: number = 0; order < orderCount; order++) {
      const w: number[] = controls.weights[order]!;
      controls.c[order]![j] = AutoMovieGeometryStationHermite.component(
        controls.a,
        controls.b,
        w,
        j,
      );
      controls.c[order]![n + j] = AutoMovieGeometryStationHermite.component(
        controls.a,
        controls.b,
        w,
        n + j,
      );
      if (station.lift !== undefined) {
        const l: ILift = station.lift;
        const value: number = AutoMovieGeometryStationHermite.component(
          l.a,
          l.b,
          l.weights[order]!,
          j,
        );
        l.c[order]![j] = value;
        l.c[order]![n + j] = value;
      }
    }
    station.filled[j] = 1;
  }
}
