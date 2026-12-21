import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { orient3d } from "../../binary64/orient3d";
import { add } from "../../vectors/vector3/add";
import { length } from "../../vectors/vector3/length";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IDelaunayCell } from "./IDelaunayCell";
import type { IDelaunayFace } from "./IDelaunayFace";
import { delaunayFace } from "./delaunayFace";
import { orientDelaunayTetrahedronImplementation } from "./orientDelaunayTetrahedronImplementation";
import { prepareDelaunayCircumscribesImplementation } from "./prepareDelaunayCircumscribesImplementation";

function sharesFace(
  corners: readonly [number, number, number, number],
  face: IDelaunayFace,
): boolean {
  let matches: number = 0;
  for (let k: number = 0; k < 4; ++k) {
    const v: number = corners[k]!;
    if (v === face.low || v === face.middle || v === face.high) ++matches;
  }
  return matches === 3;
}

/**
 * The Delaunay tetrahedralization of points by Bowyer-Watson insertion in their
 * given order using exact adaptive-precision Shewchuk `orient3d` and `insphere`
 * predicates with zero coordinate joggle.
 *
 * When a cospherical or coplanar point lies on the plane of a cavity boundary
 * face, the cavity expands across that face to include the adjacent cospherical
 * tetrahedron so every inserted tetrahedron has strictly positive exact volume
 * (`orient3d < 0`, i.e. `delaunayVolume > 0`) on the unmodified input points.
 *
 * Parameter points: The points.
 * Returns: The mesh, each tetrahedron positively oriented on the exact input
 * points.
 */
export function tetrahedralizeDelaunay(
  points: readonly IAutoMovieVector3[],
): IAutoMovieTetrahedralizedMesh {
  const n: number = points.length;
  const exact: IAutoMovieVector3[] = points.map(
    (p: IAutoMovieVector3): IAutoMovieVector3 => ({ x: p.x, y: p.y, z: p.z }),
  );
  if (n < 4) return { tetrahedra: [], points: exact };

  const centre: IAutoMovieVector3 = scale(
    exact.reduce(
      (s: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
        add(s, p),
      { x: 0, y: 0, z: 0 },
    ),
    1 / n,
  );
  const radius: number = Math.max(
    ...exact.map((p: IAutoMovieVector3): number => length(subtract(p, centre))),
    Number.MIN_VALUE,
  );

  // A regular tetrahedron whose inscribed sphere, a third of its
  // circumradius, holds every point with room: circumradius 9 r gives an
  // insphere of 3 r.
  const far: number = 9 * radius;
  const all: IAutoMovieVector3[] = [
    ...exact,
    ...[
      { x: 1, y: 1, z: 1 },
      { x: 1, y: -1, z: -1 },
      { x: -1, y: 1, z: -1 },
      { x: -1, y: -1, z: 1 },
    ].map(
      (c: IAutoMovieVector3): IAutoMovieVector3 =>
        add(centre, scale(c, far / Math.sqrt(3))),
    ),
  ];

  function cell(t: [number, number, number, number]): IDelaunayCell {
    const corners: [number, number, number, number] =
      orientDelaunayTetrahedronImplementation(all, t);
    return {
      corners,
      circumscribes: prepareDelaunayCircumscribesImplementation(all, corners),
    };
  }

  let cells: IDelaunayCell[] = [cell([n, n + 1, n + 2, n + 3])];
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector3 = all[i]!;
    const bad: IDelaunayCell[] = [];
    const kept: IDelaunayCell[] = [];
    for (const one of cells) (one.circumscribes(p) ? bad : kept).push(one);
    if (bad.length === 0) continue;

    // Extract boundary faces and expand across any cospherical/coplanar face
    // that is not strictly visible from `p`, guaranteeing every new cell has
    // strictly positive exact volume.
    let boundary: IDelaunayFace[] = [];
    for (;;) {
      const faces: IDelaunayFace[] = [];
      const opposites: number[] = [];
      for (const { corners: t } of bad) {
        faces.push(
          delaunayFace(t[0], t[1], t[2]),
          delaunayFace(t[0], t[1], t[3]),
          delaunayFace(t[0], t[2], t[3]),
          delaunayFace(t[1], t[2], t[3]),
        );
        opposites.push(t[3], t[2], t[1], t[0]);
      }
      const inside: boolean[] = faces.map((): boolean => false);
      for (let a: number = 0; a < faces.length; ++a)
        for (let b: number = a + 1; b < faces.length; ++b)
          if (
            faces[a]!.low === faces[b]!.low &&
            faces[a]!.middle === faces[b]!.middle &&
            faces[a]!.high === faces[b]!.high
          ) {
            inside[a] = true;
            inside[b] = true;
          }

      let expanded: boolean = false;
      boundary = [];
      for (let index: number = 0; index < faces.length; ++index) {
        if (inside[index]) continue;
        const face: IDelaunayFace = faces[index]!;
        const f0: IAutoMovieVector3 = all[face.corners[0]]!;
        const f1: IAutoMovieVector3 = all[face.corners[1]]!;
        const f2: IAutoMovieVector3 = all[face.corners[2]]!;
        const opp: IAutoMovieVector3 = all[opposites[index]!]!;
        const oppSign: number = orient3d(
          f0.x,
          f0.y,
          f0.z,
          f1.x,
          f1.y,
          f1.z,
          f2.x,
          f2.y,
          f2.z,
          opp.x,
          opp.y,
          opp.z,
        );
        const pSign: number = orient3d(
          f0.x,
          f0.y,
          f0.z,
          f1.x,
          f1.y,
          f1.z,
          f2.x,
          f2.y,
          f2.z,
          p.x,
          p.y,
          p.z,
        );
        // `p` must lie strictly on the same side of the face as the removed
        // tetrahedron's opposite vertex (`pSign` same strict sign as `oppSign`).
        if ((oppSign < 0 && pSign < 0) || (oppSign > 0 && pSign > 0)) {
          boundary.push(face);
        } else {
          // Pull the adjacent kept tetrahedron sharing this face into `bad`.
          const adjIndex: number = kept.findIndex((c: IDelaunayCell): boolean =>
            sharesFace(c.corners, face),
          );
          if (adjIndex >= 0) {
            bad.push(kept[adjIndex]!);
            kept.splice(adjIndex, 1);
            expanded = true;
            break;
          }
        }
      }
      if (!expanded) break;
    }

    for (const { corners } of boundary)
      kept.push(cell([corners[0], corners[1], corners[2], i]));
    cells = kept;
  }

  return {
    tetrahedra: cells
      .map(
        ({ corners }: IDelaunayCell): [number, number, number, number] =>
          corners,
      )
      .filter((t: readonly number[]): boolean =>
        t.every((v: number): boolean => v < n),
      ),
    points: exact,
  };
}
