import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * The times a function crosses zero, found on each grid piece whose ends
 * differ in sign by the engine's bisection to adjacent doubles. Each piece of
 * a trajectory grid is smooth and short, so it crosses at most once, and the
 * crossing's adjacent pair is the same whatever the midpoints.
 *
 * Supply edge readings when several thresholds use the same grid.
 */
export function findVehicleCrossings(
  f: (t: number) => number,
  edges: readonly number[],
  edgeValue: (index: number) => number = (index: number): number =>
    f(edges[index]!),
): number[] {
  if (edges.length < 2) return [];
  const found: number[] = [];
  // Godot's Curve3D baked intervals share their endpoint samples. This
  // ordered walk only needs to carry the sign from that shared endpoint.
  let below: boolean = edgeValue(0) < 0;
  for (let i: number = 1; i < edges.length; ++i) {
    const wasBelow: boolean = below;
    below = edgeValue(i) < 0;
    if (wasBelow === below) continue;
    found.push(
      AutoMovieEngineMath.bracketedBisection(
        (t: number): boolean => f(t) < 0 === wasBelow,
        edges[i - 1]!,
        edges[i]!,
        Number.MIN_VALUE,
      ),
    );
  }
  return found;
}
