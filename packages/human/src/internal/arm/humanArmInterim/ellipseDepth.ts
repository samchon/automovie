import { AutoMovieEngineIllinois } from "@automovie/engine";

export function ellipseDepth(breadth: number, girth: number): number {
  function perimeter(d: number): number {
    const a: number = breadth / 2;
    const b: number = d / 2;
    const h: number = ((a - b) / (a + b)) ** 2;
    return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  }
  if (breadth <= 0 || girth <= 0)
    throw new Error("Palm ellipse proxy requires positive breadth and girth");
  const depth: number | null = AutoMovieEngineIllinois.root(
    (d: number): number => perimeter(d) - girth,
    1e-6,
    girth,
    1e-6,
    100,
  );
  if (
    depth === null ||
    depth <= 0 ||
    Math.abs(perimeter(depth) - girth) > 1e-6
  )
    throw new Error(
      "Palm Ramanujan ellipse-depth proxy has no admitted positive root for its unchanged tape",
    );
  return depth;
}
