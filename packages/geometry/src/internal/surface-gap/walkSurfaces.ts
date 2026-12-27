import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { copySeparation } from "./copySeparation";
import { fillSurfaceGapTriangle } from "./fillSurfaceGapTriangle";
import { gatherSurfaceSpot } from "./gatherSurfaceSpot";
import { listSurfaceExits } from "./listSurfaceExits";

/**
 * Walk the trees of two placed surfaces together, the nearer pair of boxes first, and read each pair
 * of parts that is nearer than `work.limit`.
 *
 * With `nearest` the limit falls with each reading and `work.best` receives the least. A cut ends that,
 * because how deep two parts lie in each other says nothing of the whole surfaces, and so does a pair
 * as near as `work.enough`. With
 * `gather` all that are as near are gathered, and with `exits` the ways out over all parts that cut
 * each other.
 */
export function walkSurfaces(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  work: ISurfaceGapWorkspace,
  nodeA: number,
  nodeB: number,
): void {
  if (work.mode === "nearest" && work.limit <= work.enough) return;
  const fromA: number = 8 * nodeA, fromB: number = 8 * nodeB;
  const countA: number = a.nodes[fromA +
    7]!, countB: number = b.nodes[fromB +
    7]!;
  if (countA > 0 && countB > 0) {
    const firstA: number = a.nodes[fromA +
      6]!, firstB: number = b.nodes[fromB +
      6]!;
    for (let i: number = firstA; i < firstA + countA; ++i) {
      const one: ISeparationCore = partOf(a, i, 0, work);
      for (let j: number = firstB; j < firstB + countB; ++j)
        visit(a, b, work, one, partOf(b, j, 1, work));
    }
    return;
  }
  const splitA: boolean = countB > 0 ||
    (countA === 0 &&
    sizeOf(a, nodeA) >= sizeOf(b, nodeB));
  const oneA: number = splitA ? nodeA + 1 : nodeA, oneB: number = splitA ? nodeB : nodeB + 1;
  const twoA: number = splitA ? a.nodes[fromA + 6]! : nodeA, twoB: number = splitA ? nodeB : b.nodes[fromB + 6]!;
  const one: number = boundNodes(a, b, work, oneA, oneB), two: number = boundNodes(a, b, work, twoA, twoB);
  if (one <= two) {
    if (one < work.limit) walkSurfaces(a, b, work, oneA, oneB);
    if (two < work.limit) walkSurfaces(a, b, work, twoA, twoB);
  } else {
    if (two < work.limit) walkSurfaces(a, b, work, twoA, twoB);
    if (one < work.limit) walkSurfaces(a, b, work, oneA, oneB);
  }
}

function visit(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  work: ISurfaceGapWorkspace,
  one: ISeparationCore,
  two: ISeparationCore,
): void {
  const { trial } = work;
  if (
    !separateCores(one, work.placed, 0, two, work.placed, 7, work.limit, work.separation, trial)
  )
    return;
  if (work.mode === "gather") gatherSurfaceSpot(work);
  else if (work.mode === "exits") listSurfaceExits(a, b, one, two, work);
  else {
    work.limit = trial.distance;
    copySeparation(trial, work.best);
  }
}

function partOf(
  body: ISurfaceGapBody,
  part: number,
  side: 0 | 1,
  { triangles, floors }: ISurfaceGapWorkspace,
): ISeparationCore {
  if (body.cores !== null) return body.cores[part]!;
  fillSurfaceGapTriangle(
    triangles[side],
    body.corners,
    9 * part,
    body.floor,
    floors[side],
  );
  return triangles[side];
}

/** Squared length of the diagonal of a box. */
function sizeOf({ nodes }: ISurfaceGapBody, node: number): number {
  const at: number = 8 * node;
  return squareOf(nodes[at + 3]! - nodes[at]!) +
    squareOf(nodes[at + 4]! - nodes[at + 1]!) +
    squareOf(nodes[at + 5]! - nodes[at + 2]!);
}

/** The least distance that two boxes in their own frames can have: that of either one from the ball around the other. */
function boundNodes(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  { relative: m, floors }: ISurfaceGapWorkspace,
  nodeA: number,
  nodeB: number,
): number {
  const i: number = 8 * nodeA, j: number = 8 * nodeB;
  const downA: number = a.nodes[i + 1] === a.floor ? floors[0] : a.nodes[i + 1]!, downB: number = b.nodes[j + 1] === b.floor ? floors[1] : b.nodes[j + 1]!;
  const ax: number = (a.nodes[i]! +
    a.nodes[i +
    3]!) /
    2, ay: number = (downA +
    a.nodes[i +
    4]!) /
    2, az: number = (a.nodes[i +
    2]! +
    a.nodes[i +
    5]!) /
    2;
  const bx: number = (b.nodes[j]! +
    b.nodes[j +
    3]!) /
    2, by: number = (downB +
    b.nodes[j +
    4]!) /
    2, bz: number = (b.nodes[j +
    2]! +
    b.nodes[j +
    5]!) /
    2;
  const hax: number = a.nodes[i +
    3]! -
    ax, hay: number = a.nodes[i +
    4]! -
    ay, haz: number = a.nodes[i +
    5]! -
    az;
  const hbx: number = b.nodes[j +
    3]! -
    bx, hby: number = b.nodes[j +
    4]! -
    by, hbz: number = b.nodes[j +
    5]! -
    bz;
  const dx: number = m[0]! * bx + m[1]! * by + m[2]! * bz + m[9]! - ax;
  const dy: number = m[3]! * bx + m[4]! * by + m[5]! * bz + m[10]! - ay;
  const dz: number = m[6]! * bx + m[7]! * by + m[8]! * bz + m[11]! - az;
  const ex: number = m[0]! * dx +
    m[3]! * dy +
    m[6]! * dz, ey: number = m[1]! * dx +
    m[4]! * dy +
    m[7]! * dz, ez: number = m[2]! * dx +
    m[5]! * dy +
    m[8]! * dz;
  return Math.max(
    beyond(dx, dy, dz, hax, hay, haz) - Math.sqrt(hbx * hbx + hby * hby + hbz * hbz),
    beyond(ex, ey, ez, hbx, hby, hbz) - Math.sqrt(hax * hax + hay * hay + haz * haz),
  );
}

/** Distance of a point from a box about the origin. */
function beyond(
  x: number,
  y: number,
  z: number,
  halfX: number,
  halfY: number,
  halfZ: number,
): number {
  const dx: number = Math.max(0, Math.abs(x) - halfX), dy: number = Math.max(0, Math.abs(y) - halfY), dz: number = Math.max(0, Math.abs(z) - halfZ);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
