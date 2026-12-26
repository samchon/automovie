import type { TriangulateParameterCell64Point } from "./TriangulateParameterCell64Point";

/**
 * Triangulate a parameter rectangle from its perimeter samples only.
 *
 * The perimeter starts at the bottom-left corner and runs counterclockwise.
 */
export function triangulateParameterCell64<T>(
  boundary: readonly T[],
  coordinates: (point: T) => readonly [number, number],
): [T, T, T][] {
  const points: TriangulateParameterCell64Point<T>[] = [];
  let u0: number = Infinity,
    u1: number = -Infinity,
    v0: number = Infinity,
    v1: number = -Infinity;
  for (const value of boundary) {
    const uv: readonly [number, number] = coordinates(value);
    points.push({ value, u: uv[0], v: uv[1] });
    u0 = Math.min(u0, uv[0]);
    u1 = Math.max(u1, uv[0]);
    v0 = Math.min(v0, uv[1]);
    v1 = Math.max(v1, uv[1]);
  }
  if (
    points.length < 4 ||
    !(u0 < u1) ||
    !(v0 < v1) ||
    points.some(
      (p: TriangulateParameterCell64Point<T>): boolean =>
        p.u !== u0 && p.u !== u1 && p.v !== v0 && p.v !== v1,
    )
  )
    throw new Error("A nonempty rectangular parameter perimeter required");
  const bottom: TriangulateParameterCell64Point<T>[] = points.filter(
    (p: TriangulateParameterCell64Point<T>): boolean => p.v === v0,
  );
  const top: TriangulateParameterCell64Point<T>[] = points
    .filter((p: TriangulateParameterCell64Point<T>): boolean => p.v === v1)
    .reverse();
  const sides: TriangulateParameterCell64Point<T>[][] = [
    points
      .filter((p: TriangulateParameterCell64Point<T>): boolean => p.u === u0 && p.v > v0 && p.v < v1)
      .reverse(),
    points.filter((p: TriangulateParameterCell64Point<T>): boolean => p.u === u1 && p.v > v0 && p.v < v1),
  ];
  if (
    [bottom, top].some(
      (row: TriangulateParameterCell64Point<T>[]): boolean =>
        row.length < 2 ||
        row[0]!.u !== u0 ||
        row.at(-1)!.u !== u1 ||
        row.some(
          (p: TriangulateParameterCell64Point<T>, i: number): boolean => i > 0 && row[i - 1]!.u > p.u,
        ),
    ) ||
    sides.some((row: TriangulateParameterCell64Point<T>[]): boolean =>
      row.some(
        (p: TriangulateParameterCell64Point<T>, i: number): boolean => i > 0 && row[i - 1]!.v > p.v,
      ),
    )
  )
    throw new Error("Counterclockwise monotone rectangle sides required");
  const triangles: [TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>][] = [];
  let i: number = 0,
    j: number = 0;
  while (i + 1 < bottom.length || j + 1 < top.length) {
    if (
      j + 1 === top.length ||
      (i + 1 < bottom.length && bottom[i + 1]!.u <= top[j + 1]!.u)
    ) {
      triangles.push([bottom[i]!, bottom[i + 1]!, top[j]!]);
      i++;
    } else {
      triangles.push([bottom[i]!, top[j + 1]!, top[j]!]);
      j++;
    }
  }
  for (let side: number = 0; side < 2; side++) {
    const inner: TriangulateParameterCell64Point<T>[] = sides[side]!,
      u: number = side === 0 ? u0 : u1;
    if (!inner.length) continue;
    let found: boolean = false;
    for (let f: number = 0; f < triangles.length && !found; f++)
      for (let k: number = 0; k < 3 && !found; k++) {
        const triangle: [TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>] = triangles[f]!,
          a: TriangulateParameterCell64Point<T> = triangle[k]!,
          b: TriangulateParameterCell64Point<T> = triangle[(k + 1) % 3]!,
          c: TriangulateParameterCell64Point<T> = triangle[(k + 2) % 3]!;
        // Rounded-coincident corner samples can create a degenerate triangle on
        // this side. Split the actual rectangle edge, not that zero-area record.
        if (a.u !== u || b.u !== u || a.v === b.v || c.u === u) continue;
        const chain: TriangulateParameterCell64Point<T>[] = [
          a,
          ...(a.v < b.v ? inner : [...inner].reverse()),
          b,
        ];
        triangles[f] = [chain[0]!, chain[1]!, c];
        for (let n: number = 1; n + 1 < chain.length; n++)
          triangles.push([chain[n]!, chain[n + 1]!, c]);
        found = true;
      }
    if (!found)
      throw new Error("An exterior rectangle edge could not be resolved");
  }
  return triangles.map(
    (
      triangle: [TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>, TriangulateParameterCell64Point<T>],
    ): [T, T, T] => [
      triangle[0].value,
      triangle[1].value,
      triangle[2].value,
    ],
  );
}
