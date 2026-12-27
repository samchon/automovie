import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

/**
 * Keep the fitted distance across each declared overlap and closed fastening.
 * The two sides of a seam already name the same particle. A stitch in the
 * topology alone has no fitted separation and still joins its sides in one point.
 */
export function sewnPoints(
  { closures = [], masses, overlays = [], particles }: Topology,
  shut: readonly string[],
  fitted?: IFitting,
): readonly number[] {
  const joins: [number, number][] = [];
  const apart: [number, number][] = [];
  for (const { id, above, below } of overlays) {
    const pairs: [number, number][] = fitted?.cut.overlays.some(
      (overlay) => overlay.id === id,
    )
      ? apart
      : joins;
    for (const [i, row] of above.entries())
      pairs.push([particles[row]!, particles[below[i]!]!]);
  }
  for (const { id, left, right } of closures) {
    if (!shut.includes(id)) continue;
    const pairs: [number, number][] = fitted?.cut.closures.some(
      (closure) => closure.id === id,
    )
      ? apart
      : joins;
    pairs.push([particles[left]!, particles[right]!]);
  }
  const points: readonly number[] = joins.length
    ? joinedPoints(masses.length, joins)
    : masses.map((_, i) => i);
  if (!fitted || !apart.length) return points;
  const seen: Set<number> = new Set();
  for (const [a, b] of apart) {
    const left: number = points[a]!;
    const right: number = points[b]!;
    if (left === right) continue;
    const edge: number = Math.min(left, right) * masses.length +
      Math.max(left, right);
    if (seen.has(edge)) continue;
    seen.add(edge);
    fitted.ties.push(left, right);
  }
  return points;
}

type Topology = Pick<IAutoMovieGarmentTopology, "closures" | "masses" | "overlays" | "particles">;

interface IFitting {
  readonly cut: Pick<IAutoMovieGarmentCut, "closures" | "overlays">;
  /** Receives the distinct point pairs in projection order. */
  readonly ties: number[];
}

function joinedPoints(
  count: number,
  joins: readonly [number, number][],
): readonly number[] {
  const least = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
    count,
    joins,
  );
  const numbers: Map<number, number> = new Map();
  return least.map((particle) => {
    const point: number = numbers.get(particle) ?? numbers.size;
    numbers.set(particle, point);
    return point;
  });
}
