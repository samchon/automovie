import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";

import { routeIndex } from "../movement/routeIndex";

// Midpoint subdivision in unit progress, as in prepareStanceSpan. Reuse
// the solved endpoints. Only the compiled segments are read during playback.
export function prepareFloorCurve(solve: (progress: number) => IPoint) {
  const point = (time: number) => ({ time, ...solve(time) });
  const first = point(0);
  const points = [first];
  function refine(a: typeof first, b: typeof first): void {
    const middle = (a.time + b.time) / 2;
    if (a.time < middle && middle < b.time) {
      const m = point(middle);
      if (Math.abs(m.height - (a.height + b.height) / 2) > Film.FILM_REFINEMENT ||
          Math.abs(m.angle - (a.angle + b.angle) / 2) > Film.FILM_REFINEMENT_ANGLE ||
          Math.abs((m.abduction ?? 0) - ((a.abduction ?? 0) + (b.abduction ?? 0)) / 2) > Film.FILM_REFINEMENT_ANGLE) {
        refine(a, m);
        refine(m, b);
        return;
      }
    }
    points.push(b);
  }
  refine(first, point(1));
  return (time: number): IPoint => {
    const i = routeIndex(points, time, (p) => p.time);
    const a = points[i]!, b = points[i + 1];
    if (!b || time <= a.time) return a;
    const u = (time - a.time) / (b.time - a.time);
    return {
      angle: a.angle + u * (b.angle - a.angle),
      height: a.height + u * (b.height - a.height),
      abduction: a.abduction !== undefined && b.abduction !== undefined
        ? a.abduction + u * (b.abduction - a.abduction)
        : undefined,
    };
  };
}

interface IPoint {
  readonly angle: number;
  readonly height: number;
  readonly abduction?: number;
}
