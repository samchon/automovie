/** Directions at which a tape is read. A chord of 1° misses less than 0.02 mm on a girth of a metre. */
const READINGS: number = 360;

/**
 * Length of a tape pulled tight round a section, in the unit of the section. It
 * spans the hollows, so it follows the convex hull (Andrew's monotone chain).
 *
 * @param radius From the middle of the section to the skin in a direction in degrees.
 */
export function tapeHumanSkin(radius: (direction: number) => number): number {
  const points: (readonly [number, number])[] = Array.from({ length: READINGS }, (_, i): [number, number] => {
    const direction: number = i * 360 / READINGS;
    const length: number = radius(direction);
    return [length * Math.cos(direction * Math.PI / 180), length * Math.sin(direction * Math.PI / 180)];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (line: readonly (readonly [number, number])[]): (readonly [number, number])[] => {
    const hull: (readonly [number, number])[] = [];
    for (const p of line) {
      while (hull.length > 1 && cross(hull.at(-2)!, hull.at(-1)!, p) <= 0) hull.pop();
      hull.push(p);
    }
    return hull;
  };
  let length: number = 0;
  for (const hull of [half(points), half([...points].reverse())])
    for (let i: number = 1; i < hull.length; ++i) length += Math.hypot(hull[i]![0] - hull[i - 1]![0], hull[i]![1] - hull[i - 1]![1]);
  return length;
}

function cross(o: readonly [number, number], a: readonly [number, number], b: readonly [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}
