import { findTurnedLoftFaces } from "./findTurnedLoftFaces";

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
 * mean of the vertices around them and land on the surface again. The idea is
 * that of Tutte's embedding, in which every inner vertex is the mean of its
 * neighbors. On a curved surface it promises nothing, so the round with the
 * fewest turned faces is kept.
 *
 * A vertex on a crease moves only along it, and a corner where creases meet or
 * end stands still, so no crease is blunted.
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
    for (const id of loose) {
      const ring: number[] = [...neighbors[id]!].filter(
        (other) => !creased[id] || creased[other % count],
      );
      if (creased[id] && ring.length !== 2) continue;
      touched.add(id);
      const way: number[] = [0, 1, 2].map(
        (a) =>
          ring.reduce(
            (sum, other) => sum + positions[3 * other + a]! - positions[3 * id + a]!,
            0,
          ) / ring.length,
      );
      const rise: number = way.reduce(
        (sum, v, a) => sum + v * normals[3 * id + a]!,
        0,
      );
      for (let a = 0; a < 3; ++a)
        positions[3 * id + a]! += way[a]! - rise * normals[3 * id + a]!;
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
}
