/**
 * Clip a closed polygon against one half-plane, one Sutherland-Hodgman pass
 * (Sutherland and Hodgman 1974).
 *
 * A vertex is inside when its signed distance is at least `minimum`, so the
 * boundary itself is kept. Each edge is visited from the last vertex to the
 * first and then in order, emitting an edge's crossing before its inside end.
 * Convex intersection, mesh clearance and support tessellation relied on that
 * order before they shared this pass.
 *
 * Every vertex's distance is read exactly once. The distance callback may
 * throw to refuse unrepresentable arithmetic. The caller owns the crossing
 * construction, including its tolerance and scaling, and may return
 * `undefined` to drop a crossing that coincides with a kept vertex.
 */
export function clipPlanarPolygonEdge<T>(
  polygon: readonly T[],
  distance: (point: T) => number,
  minimum: number,
  crossing: (
    from: T,
    to: T,
    fromDistance: number,
    toDistance: number,
  ) => T | undefined,
): T[] {
  if (polygon.length === 0) return [];
  const result: T[] = [];
  let previous: T = polygon[polygon.length - 1]!;
  let fromDistance: number = distance(previous);
  for (const current of polygon) {
    const toDistance: number = distance(current);
    const inside: boolean = toDistance >= minimum;
    if (inside !== fromDistance >= minimum) {
      const point: T | undefined = crossing(
        previous,
        current,
        fromDistance,
        toDistance,
      );
      if (point !== undefined) result.push(point);
    }
    if (inside) result.push(current);
    previous = current;
    fromDistance = toDistance;
  }
  return result;
}
