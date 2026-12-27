import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addScaled, cross, distance, dot, normalize } from "../vectors/vector3";
import type { prepareInsetPlanes } from "./prepareInsetPlanes";

/** Intersect each plane with the inward half-spaces, nearest neighbours first. */
export function intersectInsetPlanes(
  { centre, faces, radius }: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces" | "radius">,
  { planes, beside, heights, clip }: ReturnType<typeof prepareInsetPlanes>,
): Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces"> | null {
  const slack: number = ROUNDING * radius;
  /** The last face against which each plane was tried. */
  const tried: Int32Array = new Int32Array(faces.length).fill(-1);
  const inset: IAutoMoviePhysicalHullFaces.IFace[] = [];
  let volume: number = 0;
  for (const [i, face] of faces.entries()) {
    const { normal } = face;
    const offset: number = planes[4 * i + 3]!;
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
    let { x, y, z } = foot;
    let reach: number = 0;
    const bound = (): void => {
      [x, y, z] = [0, 0, 0];
      for (const corner of loop) {
        x += corner.x / loop.length;
        y += corner.y / loop.length;
        z += corner.z / loop.length;
      }
      reach = slack;
      for (const corner of loop)
        reach =
        Math.max(reach, slack + distance(corner, { x, y, z }));
    };
    const cut = (k: number): void => {
      tried[k] = i;
      const o: number = 4 * k;
      if (planes[o]! * x + planes[o +
        1]! * y + planes[o +
        2]! * z - planes[o +
        3]! + reach <= 0 ||
        !loop.some((corner) => heights[k]!(corner) > 0)) return;
      loop = clip[k]!(loop);
      if (loop.length >= 3) bound();
    };
    bound();
    tried[i] = i;
    for (const corner of face.loop)
      for (const k of beside.get(corner)!)
        if (
        tried[k] !== i &&
        loop.length >= 3
      )
        cut(k);
    for (let k: number = 0; k < faces.length && loop.length >= 3; ++k)
      if (
      tried[k] !==
      i
    )
      cut(k);
    if (loop.length < 3) continue;
    inset.push({ ...face, offset, loop });
    for (let k: number = 1; k + 1 < loop.length; ++k)
      volume +=
        (offset -
        dot(normal, centre)) * dot(normal, cross(addScaled(loop[k]!, loop[0]!, -1), addScaled(loop[k + 1]!, loop[0]!, -1)));
  }
  return volume > 0 ? { centre, faces: inset } : null;
}

/** Share of a hull's radius by which rounding may move a plane or a corner. */
const ROUNDING: number = 1e-12;
