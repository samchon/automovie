import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionPort,
  IAutoMovieQuadraticRow,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineConstructionPortField as Field } from "../../geometry/AutoMovieEngineConstructionPortField";

type Vec2 = AutoMovieVector2Tuple;
type Point = IAutoMovieSolidIntersection.IPoint;
const TURN: number = 2 * Math.PI;

/** Derive ordinary port controls from a refused merge's retained contact. */
export function constructionContactPort(
  node: IAutoMovieConstructionJoin,
  curve: IAutoMovieSolidIntersection.ICurve,
  host: IAutoMovieSolidSurface,
  face: number,
  first: number,
  clearance: number,
): IAutoMovieConstructionPort | null {
  const points: readonly Point[] = curve.points;
  if (
    curve.winding !== 0 ||
    Math.abs(curve.partWinding) !== 1 ||
    points.some((p: Point): boolean => p.face !== face) ||
    !points.some((p: Point): boolean => p.rate[1] * curve.partWinding < 0)
  )
    return null;

  // A median local metric puts the station and phase radii on comparable
  // scales. The chart and its trims still use the original station and phase.
  const speeds: number[] = points.map((p: Point): number => {
    const jet: IAutoMovieSolidSurface.IJet = host.jet(p.y, p.theta);
    const along: number = Math.hypot(...jet.u);
    return along === 0 ? Infinity : Math.hypot(...jet.v) / along;
  });
  speeds.sort((a: number, b: number): number => a - b);
  const metric: number = speeds[Math.floor(speeds.length / 2)]!;
  // A vanishing station rate leaves the median metric unbounded.
  if (metric === 0 || metric === Infinity) return null;
  const chart: Vec2[] = points.map((p: Point): Vec2 => [p.y, metric * p.theta]);
  const pole: Vec2 | null = chartPole(chart);
  if (pole === null) return null;
  const outline: Vec2[] = chart.map(
    ([x, y]): Vec2 => [x - pole[0], y - pole[1]],
  );
  const radius: number[] = outline.map((_p: Vec2, j: number): number => {
    const clock: number = (TURN * j) / outline.length;
    return radialDistance(outline, [Math.cos(clock), Math.sin(clock)]);
  });
  if (radius.some((value: number): boolean => value <= 0)) return null;
  const shape: number[] = radius.map(
    (value: number): number => value + clearance,
  );
  const boundary = Field.periodic(shape);
  if (
    outline.some(
      ([x, y]): boolean =>
        !(boundary.at(Math.atan2(y, x))[0] > Math.hypot(x, y)),
    ) ||
    boundary.bounds[1] >= Math.PI * metric
  )
    return null;

  const rail: number[] | null = childRail(points, first, clearance);
  if (rail === null) return null;
  return {
    type: "port",
    name: node.name,
    band: node.name,
    host: node.host,
    hostFace: node.seed.hostFace,
    part: node.part,
    partFace: node.seed.partFace,
    partEnd: "bottom",
    loop: {
      centre: { station: pole[0] / 1000, phase: pole[1] / metric },
      semi: { stationMetres: 0.001, phaseRadians: 1 / metric },
      sense: 1,
      shape,
    },
    rail: rail[0]! / 1000,
    rails: rail.map((value: number): number => value / 1000),
    count: outline.length,
    rows: node.rows,
    correspondence: "length",
    ribbons: "column",
  };
}

/** The largest common inward offset of the chart polygon's edge half-planes. */
function chartPole(chart: readonly Vec2[]): Vec2 | null {
  const origin: Vec2 = chart.reduce(
    ([x, y], p): Vec2 => [x + p[0] / chart.length, y + p[1] / chart.length],
    [0, 0],
  );
  const ring: Vec2[] = chart.map(
    ([x, y]): Vec2 => [x - origin[0], y - origin[1]],
  );
  const area: number = ring.reduce(
    (sum, p, i): number => sum + cross(p, ring[(i + 1) % ring.length]!),
    0,
  );
  if (area === 0) return null;
  if (area < 0) ring.reverse();
  const indices: number[] = [0, 1, 2];
  const rows: IAutoMovieQuadraticRow[] = [];
  for (const [i, [x, y]] of ring.entries()) {
    const [nextX, nextY]: Vec2 = ring[(i + 1) % ring.length]!;
    const length: number = Math.hypot(nextX - x, nextY - y);
    if (length === 0) continue;
    const nx: number = (y - nextY) / length;
    const ny: number = (nextX - x) / length;
    rows.push({
      indices,
      weights: [nx, ny, -1],
      lower: nx * x + ny * y,
      upper: null,
    });
  }
  const fit = AutoMovieEngineMath.solveQuadraticProgram({
    diagonal: [0, 0, 0],
    linear: [0, 0, -1],
    rows,
  });
  return fit.status === 1 && fit.maximumViolation <= 1e-6 && fit.primal[2]! > 0
    ? [fit.primal[0]! + origin[0], fit.primal[1]! + origin[1]]
    : null;
}

function radialDistance(ring: readonly Vec2[], ray: Vec2): number {
  let furthest: number = 0;
  for (const [i, p] of ring.entries()) {
    const q: Vec2 = ring[(i + 1) % ring.length]!;
    const edge: Vec2 = [q[0] - p[0], q[1] - p[1]];
    const determinant: number = cross(ray, edge);
    if (determinant === 0) continue;
    const share: number = cross(p, ray) / determinant;
    if (share >= -1e-12 && share <= 1 + 1e-12)
      furthest = Math.max(furthest, cross(p, edge) / determinant);
  }
  return furthest;
}

function childRail(
  points: readonly Point[],
  first: number,
  clearance: number,
): number[] | null {
  const count: number = Math.min(128, points.length);
  const step: number = TURN / count;
  const reach: number[] = Array.from({ length: count }, (_, j): number => {
    let distance: number = Infinity;
    let nearest: number = -Infinity;
    let furthest: number = -Infinity;
    for (const p of points) {
      const difference: number = p.phi - j * step;
      const angle: number = Math.abs(
        Math.atan2(Math.sin(difference), Math.cos(difference)),
      );
      if (angle < distance) [distance, nearest] = [angle, p.s - first];
      if (angle <= 1.1 * step) furthest = Math.max(furthest, p.s - first);
    }
    return furthest === -Infinity ? nearest : furthest;
  });
  const extent: number[] = reach.map(
    (value: number, k: number): number =>
      (2 * value + reach[(k + count - 1) % count]! + reach[(k + 1) % count]!) /
        4 +
      clearance,
  );
  // Penalize squared bending of a low-order periodic field that encloses
  // every control. Uniform samples make the Fourier objective diagonal.
  const modes: number = Math.min(8, Math.floor((count - 1) / 2));
  const frequencies: number[] = Array.from(
    { length: modes },
    (_, k): number => k + 1,
  );
  const values: number[][] = extent.map((_, j): number[] => [
    1,
    ...frequencies.map((n: number): number => Math.cos(n * j * step)),
    ...frequencies.map((n: number): number => Math.sin(n * j * step)),
  ]);
  const indices: number[] = Array.from(
    { length: 2 * modes + 1 },
    (_, i): number => i,
  );
  const fit = AutoMovieEngineMath.solveQuadraticProgram({
    diagonal: [
      1,
      ...[...frequencies, ...frequencies].map(
        (n: number): number => 0.5 + 0.003 * n ** 4,
      ),
    ],
    linear: indices.map(
      (i: number): number =>
        -extent.reduce(
          (sum, value, j): number => sum + (value * values[j]![i]!) / count,
          0,
        ),
    ),
    rows: values.map(
      (weights, j): IAutoMovieQuadraticRow => ({
        indices,
        weights,
        lower: extent[j]!,
        upper: null,
      }),
    ),
  });
  if (fit.status !== 1 || fit.maximumViolation > 1e-6) return null;
  const rail: number[] = values.map((weights: number[]): number =>
    weights.reduce(
      (sum, weight, i): number => sum + weight * fit.primal[i]!,
      0,
    ),
  );
  const field = Field.periodic(rail);
  return field.bounds[0] > 0 &&
    points.every((p: Point): boolean => first + field.at(p.phi)[0] > p.s)
    ? rail
    : null;
}

function cross(a: Vec2, b: Vec2): number {
  return a[0] * b[1] - a[1] * b[0];
}
