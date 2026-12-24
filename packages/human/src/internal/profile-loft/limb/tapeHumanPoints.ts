/**
 * Length of a tape pulled tight round the points of a section, in their unit. It
 * spans the hollows, so it follows the convex hull (Andrew's monotone chain).
 */
export function tapeHumanPoints(
  section: readonly (readonly [number, number])[],
): number {
  const points: (readonly [number, number])[] = [...section].sort(
    (a, b) => a[0] - b[0] || a[1] - b[1],
  );
  const half = (
    line: readonly (readonly [number, number])[],
  ): (readonly [number, number])[] => {
    const hull: (readonly [number, number])[] = [];
    for (const p of line) {
      while (hull.length > 1 && cross(hull.at(-2)!, hull.at(-1)!, p) <= 0)
        hull.pop();
      hull.push(p);
    }
    return hull;
  };
  let length: number = 0;
  for (const hull of [half(points), half([...points].reverse())])
    for (let i: number = 1; i < hull.length; ++i)
      length +=
        Math.hypot(hull[i]![0] - hull[i - 1]![0], hull[i]![1] - hull[i - 1]![1]);
  return length;
}

function cross(
  o: readonly [number, number],
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}
