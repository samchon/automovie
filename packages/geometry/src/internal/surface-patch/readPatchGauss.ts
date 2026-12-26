import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IPatchGauss } from "./IPatchGauss";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchOperators } from "./IPatchOperators";
import type { IPatchRim } from "./IPatchRim";
import type { IPatchSums } from "./IPatchSums";
import type { IPatchSystems } from "./IPatchSystems";
import type { IPatchTerm } from "./IPatchTerm";
import { patchTriangleNormal } from "./patchTriangleNormal";

/**
 * Compare the Gauss curvature of a patch with the harmonic function that takes
 * the neighbours' values on the rim. Rim vertices that keep only their place
 * ask for no value.
 *
 * @param turn Missing angle at each vertex.
 * @param systems Eliminations kept from the steps before.
 * @returns Null when no rim vertex gives a value, or the metric admits none.
 */
export function readPatchGauss(
  mesh: IPatchMesh,
  rim: IPatchRim,
  { stiffness, areas }: IPatchOperators,
  { normals, sums }: IPatchSums,
  turn: Float64Array,
  systems: IPatchSystems,
): IPatchGauss | null {
  const { positions, triangles, fixed } = mesh;
  const given = (v: number): boolean => v < fixed && rim.order[v]! > 0;
  const open: number[] = [...areas.keys()].filter((v) => !given(v));
  if (open.length === areas.length) return null;
  const place: Map<number, number> = new Map(open.map((v, i) => [v, i]));
  const terms: IPatchTerm[] = [
    {
      rows: open.map(
        (v) =>
          new Map(
            [...stiffness[v]!].flatMap(([w, value]) =>
              place.has(w) ? [[place.get(w)!, value] as const] : [],
            ),
          ),
      ),
      weight: 1,
    },
  ];
  const solve = systems
    .gauss(
      terms,
      open.flatMap((v) => positions.slice(3 * v, 3 * v + 3)),
    )
    .factor(terms);
  if (solve === null) return null;
  const wanted: Float64Array = solve(
    Float64Array.from(open, (v) => {
      let pull: number = 0;
      for (const [w, value] of stiffness[v]!)
        if (given(w)) pull -= value * rim.gauss[w]!;
      return pull;
    }),
  );
  const change: Map<number, number>[] = Array.from(areas, () => new Map());
  const excess: Float64Array = areas.map((area, v) => {
    if (v < fixed) return 0;
    const asked: number = area * wanted[place.get(v)!]!;
    // The area shrinks by the curvature sum times the displacement.
    change[v]!.set(v - fixed, sums[v]! * asked);
    return turn[v]! - asked;
  });
  const read = (from: ArrayLike<number>, v: number): AutoMovieVector3Tuple => [
    from[3 * v]!,
    from[3 * v + 1]!,
    from[3 * v + 2]!,
  ];
  for (let i: number = 0; i < triangles.length; ++i) {
    const o: number = triangles[i]!;
    if (o < fixed) continue;
    const t: number = i - (i % 3);
    const a: number = triangles[t + ((i + 1) % 3)]!;
    const b: number = triangles[t + ((i + 2) % 3)]!;
    const facing: AutoMovieVector3Tuple | null = Vector.unit(
      patchTriangleNormal(positions, o, a, b),
    );
    if (facing === null) continue;
    // An angle opens as its legs turn apart within the triangle's plane.
    const toA: AutoMovieVector3Tuple = Vector.sub(
      read(positions, a),
      read(positions, o),
    );
    const toB: AutoMovieVector3Tuple = Vector.sub(
      read(positions, b),
      read(positions, o),
    );
    const byA: AutoMovieVector3Tuple = Vector.scale(
      Vector.cross(toA, facing),
      1 / Vector.dot(toA, toA),
    );
    const byB: AutoMovieVector3Tuple = Vector.scale(
      Vector.cross(facing, toB),
      1 / Vector.dot(toB, toB),
    );
    const row: Map<number, number> = change[o]!;
    for (const [v, by] of [
      [a, byA],
      [b, byB],
      [o, Vector.scale(Vector.add(byA, byB), -1)],
    ] as const)
      if (v >= fixed)
        row.set(
          v - fixed,
          (row.get(v - fixed) ?? 0) - Vector.dot(by, read(normals, v)),
        );
  }
  return { excess, change };
}
