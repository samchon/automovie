/*
 * The seconds a function crosses zero, found on each grid piece whose ends
 * differ in sign by bisection to binary64. Each piece of a trajectory grid is
 * smooth and short, so it crosses at most once.
 */
export function findVehicleCrossings(
  f: (seconds: number) => number,
  edges: readonly number[],
): number[] {
  if (edges.length < 2) return [];
  const found: number[] = [];
  // Godot's Curve3D baked intervals share their endpoint samples. This
  // ordered walk only needs to carry the sign from that shared endpoint.
  let below: boolean = f(edges[0]!) < 0;
  for (let i: number = 1; i < edges.length; ++i) {
    const a: number = edges[i - 1]!;
    const b: number = edges[i]!;
    const wasBelow: boolean = below;
    below = f(b) < 0;
    if (wasBelow === below) continue;
    let low: number = a;
    let high: number = b;
    for (let step: number = 0; step < 1100; ++step) {
      const middle: number = low + (high - low) / 2;
      if (middle === low || middle === high) break;
      if (f(middle) < 0 === wasBelow) low = middle;
      else high = middle;
    }
    found.push(high);
  }
  return found;
}
