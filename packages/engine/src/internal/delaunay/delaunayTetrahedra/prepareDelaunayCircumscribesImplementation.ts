import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * Prepare whether points lie strictly inside a tetrahedron's circumsphere.
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: A reader of whether a point lies inside; false for a flat
 * tetrahedron.
 */
export function prepareDelaunayCircumscribesImplementation(
  points: readonly IAutoMovieVector3[],
  t: readonly [number, number, number, number],
): (p: IAutoMovieVector3) => boolean {
  // The circumcentre c solves 2 (q_k - a) · c = |q_k|² - |a|² for the
  // three other corners q_k, by Cramer's rule.
  const a: IAutoMovieVector3 = points[t[0]]!;
  const rows: IAutoMovieVector3[] = [t[1], t[2], t[3]].map(
    (i: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(points[i]!, a),
        2,
      ),
  );
  const rhs: number[] = [t[1], t[2], t[3]].map(
    (i: number): number =>
      AutoMovieEngineVector3.dot(points[i]!, points[i]!) -
      AutoMovieEngineVector3.dot(a, a),
  );
  function det(
    u: IAutoMovieVector3,
    v: IAutoMovieVector3,
    w: IAutoMovieVector3,
  ): number {
    return AutoMovieEngineVector3.dot(u, AutoMovieEngineVector3.cross(v, w));
  }
  function column(k: number): IAutoMovieVector3[] {
    return rows.map((r: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
      k === 0
        ? { x: rhs[i]!, y: r.y, z: r.z }
        : k === 1
          ? { x: r.x, y: rhs[i]!, z: r.z }
          : { x: r.x, y: r.y, z: rhs[i]! },
    );
  }
  const d: number = det(rows[0]!, rows[1]!, rows[2]!);
  if (d === 0) return (): boolean => false;
  const [cx, cy, cz] = [0, 1, 2].map((k: number): number => {
    const m: IAutoMovieVector3[] = column(k);
    return det(m[0]!, m[1]!, m[2]!) / d;
  }) as [number, number, number];
  const c: IAutoMovieVector3 = { x: cx, y: cy, z: cz };
  const radius: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(a, c),
  );
  return (p: IAutoMovieVector3): boolean =>
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(p, c)) <
    radius;
}
