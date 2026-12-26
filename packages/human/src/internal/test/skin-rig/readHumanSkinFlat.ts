import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * How far a level section of a left limb runs forwards within a millimetre of its innermost point.
 * That of a circle of 85 mm runs 26, and a flat face runs over its whole breadth.
 */
export function readHumanSkinFlat(points: readonly (readonly [left: number, ahead: number])[]): number {
  const [x, z]: number[] = [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis]!, 0) / points.length);
  const turnOf = ([left, ahead]: readonly [number, number]): number => AutoMovieGeometryMath.atan2(ahead - z!, x! - left);
  const ring: readonly (readonly [number, number])[] = [...points].sort((a, b) => turnOf(a) - turnOf(b));
  const line: number = Math.min(...points.map(([left]) => left)) + 1;
  const ends: number[] = ring.flatMap(([left, ahead], i) => {
    const [nextLeft, nextAhead]: readonly [number, number] = ring[(i + 1) % ring.length]!;
    return left < line === nextLeft < line ? [] : [ahead + (nextAhead - ahead) * (line - left) / (nextLeft - left)];
  });
  return Math.max(...ends) - Math.min(...ends);
}
