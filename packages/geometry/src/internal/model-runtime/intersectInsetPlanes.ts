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
  const planeTree: IPlaneNode | null =
    faces.length >= 8 ? buildPlaneTree(faces, planes) : null;
  const candidateStack: IPlaneNode[] = [];
  const candidates: number[] = [];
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
    if (loop.length >= 3) {
      if (planeTree === null) {
        for (let k: number = 0; k < faces.length && loop.length >= 3; ++k)
          if (tried[k] !== i) cut(k);
      } else {
        // Query only subtrees whose conservative upper bound on (n . c - d + reach) > 0.
        // Because clipping shrinks the loop ball inside its initial ball, every plane that
        // can cut the loop is contained in the initial candidate set, visited in index order.
        candidates.length = 0;
        candidateStack.length = 0;
        candidateStack.push(planeTree);
        const tol: number =
          8 * Number.EPSILON * (Math.abs(x) + Math.abs(y) + Math.abs(z) + radius);
        while (candidateStack.length > 0) {
          const node: IPlaneNode = candidateStack.pop()!;
          const maxVal: number =
            (x >= 0 ? node.maxNx : node.minNx) * x +
            (y >= 0 ? node.maxNy : node.minNy) * y +
            (z >= 0 ? node.maxNz : node.minNz) * z -
            node.minOffset +
            reach +
            tol;
          if (maxVal <= 0) continue;
          if (node.indices !== null) {
            for (let m: number = 0; m < node.indices.length; ++m) {
              const k: number = node.indices[m]!;
              if (tried[k] !== i) candidates.push(k);
            }
          } else {
            candidateStack.push(node.right!, node.left!);
          }
        }
        candidates.sort((a: number, b: number): number => a - b);
        for (let m: number = 0; m < candidates.length && loop.length >= 3; ++m) {
          const k: number = candidates[m]!;
          if (tried[k] !== i) cut(k);
        }
      }
    }
    if (loop.length < 3) continue;
    inset.push({ ...face, offset, loop });
    for (let k: number = 1; k + 1 < loop.length; ++k)
      volume +=
        (offset -
        dot(normal, centre)) * dot(normal, cross(addScaled(loop[k]!, loop[0]!, -1), addScaled(loop[k + 1]!, loop[0]!, -1)));
  }
  return volume > 0 ? { centre, faces: inset } : null;
}

interface IPlaneNode {
  readonly minNx: number;
  readonly maxNx: number;
  readonly minNy: number;
  readonly maxNy: number;
  readonly minNz: number;
  readonly maxNz: number;
  readonly minOffset: number;
  readonly indices: readonly number[] | null;
  readonly left: IPlaneNode | null;
  readonly right: IPlaneNode | null;
}

function buildPlaneTree(
  faces: readonly IAutoMoviePhysicalHullFaces.IFace[],
  planes: ArrayLike<number>,
): IPlaneNode {
  const n: number = faces.length;
  const nx: Float64Array = new Float64Array(n);
  const ny: Float64Array = new Float64Array(n);
  const nz: Float64Array = new Float64Array(n);
  const off: Float64Array = new Float64Array(n);
  const all: number[] = new Array<number>(n);
  for (let i: number = 0; i < n; ++i) {
    const face = faces[i]!;
    nx[i] = face.normal.x;
    ny[i] = face.normal.y;
    nz[i] = face.normal.z;
    off[i] = planes[4 * i + 3]!;
    all[i] = i;
  }
  const build = (ids: number[]): IPlaneNode => {
    let minNx: number = Infinity;
    let maxNx: number = -Infinity;
    let minNy: number = Infinity;
    let maxNy: number = -Infinity;
    let minNz: number = Infinity;
    let maxNz: number = -Infinity;
    let minOffset: number = Infinity;
    for (let m: number = 0; m < ids.length; ++m) {
      const k: number = ids[m]!;
      const x: number = nx[k]!;
      const y: number = ny[k]!;
      const z: number = nz[k]!;
      const d: number = off[k]!;
      if (x < minNx) minNx = x;
      if (x > maxNx) maxNx = x;
      if (y < minNy) minNy = y;
      if (y > maxNy) maxNy = y;
      if (z < minNz) minNz = z;
      if (z > maxNz) maxNz = z;
      if (d < minOffset) minOffset = d;
    }
    if (ids.length <= 2) {
      return {
        minNx,
        maxNx,
        minNy,
        maxNy,
        minNz,
        maxNz,
        minOffset,
        indices: ids,
        left: null,
        right: null,
      };
    }
    const sx: number = maxNx - minNx;
    const sy: number = maxNy - minNy;
    const sz: number = maxNz - minNz;
    const axis: Float64Array = sx >= sy && sx >= sz ? nx : sy >= sz ? ny : nz;
    ids.sort((a: number, b: number): number => axis[a]! - axis[b]! || a - b);
    const mid: number = ids.length >> 1;
    const left: IPlaneNode = build(ids.slice(0, mid));
    const right: IPlaneNode = build(ids.slice(mid));
    return {
      minNx,
      maxNx,
      minNy,
      maxNy,
      minNz,
      maxNz,
      minOffset,
      indices: null,
      left,
      right,
    };
  };
  return build(all);
}

/** Share of a hull's radius by which rounding may move a plane or a corner. */
const ROUNDING: number = 1e-12;
