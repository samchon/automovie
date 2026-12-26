import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { findWidestLoftStep } from "./findWidestLoftStep";

/**
 * Most rounds of laying turned faces out again. A round carries the rim of a
 * patch one vertex further in, and a turned face is caused by the few cells
 * around one vertex, so twelve reach across any such patch. The number bounds
 * the work. What is turned after it stays, and the caller tells it.
 */
const ROUNDS: number = 12;

/**
 * Lay out again the faces of a contour that lie turned over against the surface.
 *
 * Where cells of very different sizes meet, a vertex can land beyond the faces
 * around it. Every vertex of such a face and its direct neighbors then go to the
 * place farthest inside the sides around them and land on the surface again. The
 * mean of the neighbors would not do: it lies between them, while beside a crease
 * that bends into the patch the vertex belongs beyond them. On a curved surface
 * this promises nothing, so the round with the fewest turned faces is kept.
 *
 * A vertex on a crease moves only along it, to the mean of its neighbors there,
 * and a corner where creases meet or end stands still, so no crease is blunted.
 *
 * @param contour Its positions and normals change in place. Reflected vertices
 *   follow the first `neighbors.length`, which alone are moved. `land` brings a
 *   vertex onto the surface and sets its normal, and `reflect` places the
 *   reflected vertices.
 */
export function unfoldLoftFaces(contour: {
  readonly positions: number[];
  readonly normals: number[];
  readonly faces: readonly (readonly number[])[];
  readonly neighbors: readonly ReadonlySet<number>[];
  readonly creased: readonly boolean[];
  readonly land: (id: number) => void;
  readonly reflect: () => void;
}): void {
  const { positions, normals, faces, neighbors, creased, land, reflect } =
    contour;
  const count: number = neighbors.length;
  let turned: readonly (readonly number[])[] = findTurnedLoftFaces(contour);
  if (!turned.length) return;
  const touched: Set<number> = new Set();
  let fewest: number = turned.length;
  let kept: number[] = positions.slice();
  for (let round = 0; round < ROUNDS && turned.length; ++round) {
    const loose: Set<number> = new Set(
      turned.flatMap((face) => face.map((id) => id % count)),
    );
    for (const id of [...loose])
      for (const other of neighbors[id]!) loose.add(other % count);
    // The sides of the faces around each vertex that it does not touch.
    const rims: Map<number, [number, number][]> = new Map();
    for (const id of loose) if (!creased[id]) rims.set(id, []);
    for (const face of faces)
      face.forEach((id, at) => {
        const rim: [number, number][] | undefined = rims.get(id);
        if (!rim) return;
        for (let i = 1; i + 1 < face.length; ++i)
          rim.push([face[(at + i) % face.length]!, face[(at + i + 1) % face.length]!]);
      });
    for (const id of loose) {
      const sides: [number, number][] | undefined = rims.get(id);
      const step: AutoMovieVector3Tuple | null = sides
        ? findWidestLoftStep({ positions, normals, vertex: id, sides })
        : slide(id);
      if (!step) continue;
      touched.add(id);
      for (let a = 0; a < 3; ++a) positions[3 * id + a]! += step[a]!;
      land(id);
    }
    reflect();
    turned = findTurnedLoftFaces({ positions, normals, faces });
    if (turned.length < fewest) {
      fewest = turned.length;
      kept = positions.slice();
    }
  }
  if (turned.length === fewest) return;
  for (const id of touched) {
    for (let a = 0; a < 3; ++a) positions[3 * id + a] = kept[3 * id + a]!;
    land(id);
  }
  reflect();

  /** Step of a vertex along its crease to the mean of its two neighbors there. */
  function slide(id: number): AutoMovieVector3Tuple | null {
    const ring: number[] = [...neighbors[id]!].filter((other) => creased[other % count]);
    if (ring.length !== 2) return null;
    const way: number[] = [0, 1, 2].map((a) =>
      ring.reduce((sum, other) => sum + positions[3 * other + a]! - positions[3 * id + a]!, 0) / 2);
    const rise: number = way.reduce((sum, v, a) => sum + v * normals[3 * id + a]!, 0);
    const [x, y, z] = way.map((v, a) => v - rise * normals[3 * id + a]!) as AutoMovieVector3Tuple;
    return [x, y, z];
  }
}
