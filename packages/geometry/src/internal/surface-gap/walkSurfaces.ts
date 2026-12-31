import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { compareSeparationGaps } from "../shape-separation/compareSeparationGaps";
import { separateCores } from "../shape-separation/separateCores";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { advancePair } from "./advancePair";
import { copySeparation } from "./copySeparation";
import { fillSurfaceGapTriangle } from "./fillSurfaceGapTriangle";
import { gatherSurfaceSpot } from "./gatherSurfaceSpot";
import { listSurfaceExits } from "./listSurfaceExits";

/**
 * Walk the trees of two placed surfaces together, the nearer pair of boxes first, and read each pair
 * of parts that is nearer than `work.limit`.
 *
 * With `nearest` the limit falls with each reading and `work.best` receives the least. A cut ends that,
 * unless `work.enough` is negative infinity to seek the deepest cut. So does a pair
 * as near as `work.enough`. With
 * `advance` the limit falls with `work.ahead`, the way that A may go along `work.course` before a pair
 * comes nearer than `work.clear`, and `work.best` receives that pair. With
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
  if (isAnswered(work)) return;
  const fromA: number = 8 * nodeA, fromB: number = 8 * nodeB;
  const countA: number = a.nodes[fromA +
    7]!, countB: number = b.nodes[fromB +
    7]!;
  if (countA > 0 && countB > 0) {
    const firstA: number = a.nodes[fromA +
      6]!, firstB: number = b.nodes[fromB +
      6]!;
    if (b.cores === null)
      for (let j: number = 0; j < countB; ++j) fill(b, firstB + j, 1, 1 + j, work);
    for (let i: number = firstA; i < firstA + countA; ++i) {
      if (a.cores === null) fill(a, i, 0, 0, work);
      const one: ISeparationCore = a.cores === null ? work.triangles[0]! : a.cores[i]!;
      for (let j: number = 0; j < countB; ++j) {
        visit(a, b, work, one, b.cores === null ? work.triangles[1 + j]! : b.cores[firstB + j]!,
          a.cores === null ? i : firstB + j);
        if (isAnswered(work)) return;
      }
    }
    return;
  }
  const splitA: boolean = countB > 0 ||
    (countA === 0 &&
    sizeOf(a, nodeA) >= sizeOf(b, nodeB));
  const oneA: number = splitA ? nodeA + 1 : nodeA, oneB: number = splitA ? nodeB : nodeB + 1;
  const twoA: number = splitA ? a.nodes[fromA + 6]! : nodeA, twoB: number = splitA ? nodeB : b.nodes[fromB + 6]!;
  const one: number = boundNodes(a, b, work, oneA, oneB), two: number = boundNodes(a, b, work, twoA, twoB);
  // A box distance is a lower bound on separation, not on penetration.
  // When seeking the deepest cut or all as deep, keep every potentially overlapping box.
  const deepest = (work.mode === "nearest" && work.enough === -Infinity) ||
    (work.mode === "gather" && work.limit <= 0);
  if (one <= two) {
    if (one < work.limit || (deepest && one <= 0)) walkSurfaces(a, b, work, oneA, oneB);
    if (two < work.limit || (deepest && two <= 0)) walkSurfaces(a, b, work, twoA, twoB);
  } else {
    if (two < work.limit || (deepest && two <= 0)) walkSurfaces(a, b, work, twoA, twoB);
    if (one < work.limit || (deepest && one <= 0)) walkSurfaces(a, b, work, oneA, oneB);
  }
}

function visit(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  work: ISurfaceGapWorkspace,
  one: ISeparationCore,
  two: ISeparationCore,
  face: number,
): void {
  const { trial } = work;
  if (
    !separateCores(one, work.placed, 0, two, work.placed, 7, work.limit, work.separation, trial)
  )
    return;
  if (work.mode === "gather") gatherSurfaceSpot(work);
  else if (work.mode === "exits") listSurfaceExits(a, b, one, two, work);
  else if (work.mode === "advance") advancePair(one, two, work);
  else {
    const { exact, sphere } = work.separation;
    if (work.exact && exact && sphere.far === work.limit &&
      compareSeparationGaps(exact, work.exact) >= 0) return;
    work.exact = exact;
    work.nearestFace = face;
    work.limit = exact ? sphere.far : trial.distance;
    copySeparation(trial, work.best);
  }
}

/** Whether no further pair can change what the walk was asked. */
function isAnswered({ mode, limit, enough, ahead }: ISurfaceGapWorkspace): boolean {
  // A tangent does not rule out an overlapping part in another leaf.
  return mode === "nearest" ? limit < enough || (enough > 0 && limit === enough) : mode === "advance" && ahead === 0;
}

function fill(
  body: ISurfaceGapBody,
  part: number,
  side: 0 | 1,
  place: number,
  { triangles, floors }: ISurfaceGapWorkspace,
): void {
  fillSurfaceGapTriangle(
    triangles[place]!,
    body.corners,
    9 * part,
    body.floor,
    floors[side],
  );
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
  // Include endpoint rounding, both frame changes and the two box
  // norms. An overflowing box cannot prove that a pair is too far.
  const size = Math.abs(ax) + Math.abs(ay) + Math.abs(az) + Math.abs(bx) + Math.abs(by) +
    Math.abs(bz) + hax + hay + haz + hbx + hby + hbz + Math.abs(m[9]!) + Math.abs(m[10]!) + Math.abs(m[11]!);
  if (!(size < Infinity)) return -Infinity;
  const lower = Math.max(
    beyond(dx, dy, dz, hax, hay, haz) - hypotBinary64(hbx, hby, hbz),
    beyond(ex, ey, ez, hbx, hby, hbz) - hypotBinary64(hax, hay, haz),
  );
  return lower < Infinity ? lower - 128 * (Number.EPSILON * size + Number.MIN_VALUE) : -Infinity;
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
  return hypotBinary64(dx, dy, dz);
}
