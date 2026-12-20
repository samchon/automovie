import type {
  IAutoMovieGarmentDeclaration, IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutStation } from "./cutStation";

export function cutWidth(
  width: IAutoMovieGarmentDeclaration.IWidth,
  charts: ReadonlyMap<string, ICutChart>,
  values: ReadonlyMap<string, number>,
): number {
  let sum: number = 0;
  for (const part of width.across) {
    const chart: ICutChart | undefined = charts.get(part.piece);
    if (!chart) throw new RangeError(`Unknown panel ${part.piece}`);
    const y: number = cutCoordinates(values, chart.landmarks).point(part.point).y;
    let found: boolean = false;
    for (const edge of chart.panel.edges) {
      for (let i: number = 1; i < edge.points.length; ++i)
        sum += crossing(edge.points[i - 1]!, edge.points[i]!, y);
      for (const dart of chart.panel.darts ?? []) {
        if (dart.edge !== edge.id) continue;
        const length: number = cutLength(edge.points);
        const p: IAutoMovieVector2 = cutStation(edge.points, length * dart.from);
        const q: IAutoMovieVector2 = cutStation(edge.points, length * dart.to);
        sum += crossing(p, dart.apex, y) + crossing(dart.apex, q, y) - crossing(p, q, y);
      }
      for (const p of edge.points) if (p.y > y) found = true;
    }
    if (!found) throw new RangeError(`Width outside ${part.piece}`);
  }
  return sum;

  function crossing(a: IAutoMovieVector2, b: IAutoMovieVector2, y: number): number {
    if ((a.y > y) === (b.y > y)) return 0;
    const x: number = a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y));
    return a.y < b.y ? x : -x;
  }
}
