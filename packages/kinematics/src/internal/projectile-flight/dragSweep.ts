import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieProjectileFlight,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

// origin/master projectile-contact/prepareProjectileDragDeparture.ts.
// Each Hermite position lies inside its four Bezier controls. Across all
// vertical derivatives require at most one Bernstein sign change, + to -.
// Then every level below launch has at most one descending crossing.
export function dragSweep(
  { origin, radius, scope }: Launch,
  flight: IAutoMovieProjectileFlight,
): IAutoMovieWorldBounds | null {
  const min = { ...origin }, max = { ...origin };
  let falling: boolean = false;
  for (let t: number = 0; t < scope.end - scope.start;) {
    const { start, end, startState: a, endState: b } = flight.interval(t);
    const h: number = end - start;
    if (!(start <= t && t < end && Number.isFinite(h))) return null;
    const middle = Binary.binary64SumProductsSign([
      [3, b.position.y], [-3, a.position.y], [-h, a.velocity.y], [-h, b.velocity.y],
    ]);
    if (middle === undefined) return null;
    for (const rate of [a.velocity.y, middle, b.velocity.y]) {
      if (!Number.isFinite(rate) || (falling && rate > 0)) return null;
      if (rate < 0) falling = true;
    }
    for (const axis of ["x", "y", "z"] as const) {
      const first = a.position[axis], last = b.position[axis];
      const left = first + h * a.velocity[axis] / 3;
      const right = last - h * b.velocity[axis] / 3;
      min[axis] = Math.min(min[axis], first, left, right, last);
      max[axis] = Math.max(max[axis], first, left, right, last);
    }
    t = end;
  }
  for (const axis of ["x", "y", "z"] as const) {
    min[axis] -= radius;
    max[axis] += radius;
    if (!(min[axis] < max[axis] && Number.isFinite(min[axis]) && Number.isFinite(max[axis]))) return null;
  }
  return { min, max };
}
