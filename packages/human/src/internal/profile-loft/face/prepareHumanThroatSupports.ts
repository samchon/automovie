import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

interface ISupport {
  readonly point: AutoMovieVector3Tuple;
  readonly station: number;
  readonly label: string;
  readonly weight: number;
}

/**
 * Stationary constraints between the base of the neck and the measured C-point.
 * A slope needs a span on each side. Release a hold continuously as the available
 * interval shrinks from two spans to one, retaining the measured endpoint alone
 * when the two observations could no longer be distinguished.
 */
export function prepareHumanThroatSupports(
  throat: (station: number) => AutoMovieVector3Tuple,
  cervical: AutoMovieVector3Tuple,
  span: number,
  precision: number,
): readonly ISupport[] {
  const low: AutoMovieVector3Tuple = throat(0);
  const room: number = cervical[1] - low[1];
  if (room <= span) return [];
  const hold = (distance: number): number => AutoMovieGeometryUnitStepOperations.smoothstepBetween(span, 2 * span, distance);
  const supports: ISupport[] = [
    { point: low, station: 0, label: "throat(0)", weight: hold(room) },
  ];
  const high: AutoMovieVector3Tuple = throat(0.7);
  const rise: number = Math.min(room, high[1] - low[1]);
  const clear: number = Math.min(rise, room - rise);
  if (clear > span)
    supports.push({ point: high, station: 0.7, label: "throat(0.7)", weight: hold(clear) });
  if (rise > 2 * span) {
    const middle: number = (low[1] + Math.min(cervical[1], high[1])) / 2;
    let station: number = 0;
    let point: AutoMovieVector3Tuple = low;
    const held: number = AutoMovieGeometryMath.bracketedRoot((place) => {
      if (place === 0) return low[1] - middle;
      if (place === 0.7) return high[1] - middle;
      station = place;
      point = throat(place);
      return point[1] - middle;
    }, 0, 0.7, precision);
    supports.push({
      point: held === station ? point : throat(held),
      station: held,
      label: "throat(mid)",
      weight: hold(rise / 2),
    });
  }
  return supports;
}
