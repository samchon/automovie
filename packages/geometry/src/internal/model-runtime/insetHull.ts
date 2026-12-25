import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addScaled, cross, dot, normalize } from "../vectors/vector3";

/**
 * Move every face of a convex hull inward by one distance and return the faces
 * that are left, or null where none encloses a volume.
 *
 * Each moved plane keeps the part of itself that lies behind all the others, so a
 * face that vanishes needs no case of its own.
 */
export function insetHull(
  { centre, faces, radius }: IAutoMoviePhysicalHullFaces.IHull, distance: number,
): Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces"> | null {
  const inset: IAutoMoviePhysicalHullFaces.IFace[] = [];
  let volume: number = 0;
  for (const face of faces) {
    const { normal } = face;
    const offset: number = face.offset - distance;
    // A square about the centre's foot that covers the whole hull.
    const foot: IAutoMovieVector3 = addScaled(
      centre,
      normal,
      offset - dot(normal, centre),
    );
    const u: IAutoMovieVector3 = normalize(
      cross(
        normal,
        Math.abs(normal.x) < 0.5 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
      ),
    );
    const v: IAutoMovieVector3 = cross(normal, u);
    let loop: IAutoMovieVector3[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(
      ([a, b]): IAutoMovieVector3 =>
        addScaled(addScaled(foot, u, 2 * a! * radius), v, 2 * b! * radius),
    );
    for (const other of faces) {
      if (other !== face)
        loop = behind(loop, other.normal, other.offset - distance);
      if (loop.length < 3) break;
    }
    if (loop.length < 3) continue;
    inset.push({ ...face, offset, loop });
    for (let i: number = 1; i + 1 < loop.length; ++i)
      volume +=
        (offset -
        dot(normal, centre)) * dot(normal, cross(addScaled(loop[i]!, loop[0]!, -1), addScaled(loop[i + 1]!, loop[0]!, -1)));
  }
  return volume > 0 ? { centre, faces: inset } : null;
}

/** The part of a planar polygon behind a plane. */
function behind(
  loop: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  offset: number,
): IAutoMovieVector3[] {
  const kept: IAutoMovieVector3[] = [];
  for (const [i, point] of loop.entries()) {
    const next: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
    const here: number = dot(normal, point) - offset;
    const there: number = dot(normal, next) - offset;
    if (here <= 0) kept.push(point);
    if (here * there < 0)
      kept.push(addScaled(point, addScaled(next, point, -1), here / (here - there)));
  }
  return kept;
}
