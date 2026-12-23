import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";


/**
 * A loft's singular pole cannot be a regular grid row. A trim may enter
 * the gap between that pole and the last regular row after bisection.
 * Put the fan boundary beyond every such cut without moving a trim or
 * evaluating at the singularity. An out-of-domain cut remains an error.
 */
export function extendConstructionPoleGrid(
  face: IAutoMovieSolidBody.IFace,
  bottom: number | undefined,
  top: number | undefined,
): void {
  if (face.meshLoops !== undefined || face.cycles.length === 0 ||
      (bottom === undefined && top === undefined)) return;
  const rows = face.stations;
  const first = rows[0]!;
  const last = rows[rows.length - 1]!;
  let low = first;
  let high = last;
  for (const cycle of face.cycles)
    for (const point of cycle.chart) {
      if (point[0] < low) low = point[0];
      if (point[0] > high) high = point[0];
    }
  if (bottom !== undefined && bottom < low && low < first) {
    const station = bottom / 2 + low / 2;
    if (bottom < station && station < low) face.stations = [station, ...rows];
  }
  if (top !== undefined && top > high && high > last) {
    const station = high / 2 + top / 2;
    if (high < station && station < top)
      face.stations = [...face.stations, station];
  }
}
