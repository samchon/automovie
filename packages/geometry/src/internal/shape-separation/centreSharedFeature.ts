import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SEPARATION_SHARE } from "./SEPARATION_SHARE";
import { gatherSeparationFeature } from "./gatherSeparationFeature";
import { readPolygonMiddle } from "./readPolygonMiddle";

/**
 * Move the witness to the middle of the part that both supporting features
 * share.
 *
 * Parallel edges and faces meet along a segment or an area. Each of its points
 * is a valid witness, and the choice decides how a turn seems to change the
 * distance. The middle treats both sides alike, as the box and capsule of Coal
 * do (`coal-library/coal@dfe836c3e2`, BSD-3-Clause,
 * `src/narrowphase/details.h:431-694`).
 *
 * Writes what they share to `work.shared`.
 *
 * @reference [Coal](https://github.com/coal-library/coal): the middle of a shared
 * feature as the witness
 * @param slack Height below which vertices belong to the supporting feature.
 * @param settled Whether the witness that stands in `work.found` is a point of the shared part,
 *   and not only of the supporting plane.
 */
export function centreSharedFeature(
  a: ISeparationCore, b: ISeparationCore, work: ISeparationWorkspace, slack: number, settled: boolean,
): void {
  const { found, shared, relative: m, polygons: [first, second, spare] } = work;
  shared[0] = 0;
  shared[1] = 1;
  const nx: number = found[0]!, ny: number = found[1]!, nz: number = found[2]!;
  // Two directions across the normal.
  const steep: boolean = Math.abs(nz) > Math.abs(nx) &&
    Math.abs(nz) > Math.abs(ny);
  const flat: number = steep ? hypotBinary64(ny, nz) : hypotBinary64(nx, ny);
  const ux: number = steep ? 0 : -ny / flat, uy: number = steep ? nz / flat : nx / flat, uz: number = steep ? -ny / flat : 0;
  const vx: number = ny * uz -
    nz * uy, vy: number = nz * ux -
    nx * uz, vz: number = nx * uy -
    ny * ux;
  const ox: number = found[4]!, oy: number = found[5]!, oz: number = found[6]!;

  const sizeA: number = gatherSeparationFeature(
    a,
    nx,
    ny,
    nz,
    slack,
    ux,
    uy,
    uz,
    -(ux * ox + uy * oy + uz * oz),
    vx,
    vy,
    vz,
    -(vx * ox + vy * oy + vz * oz),
    first,
  );
  if (sizeA === 1) {
    if (!settled) move(first[0]!, first[1]!);
    return;
  }
  const sx: number = m[9]! -
    ox, sy: number = m[10]! -
    oy, sz: number = m[11]! -
    oz;
  const sizeB: number = gatherSeparationFeature(
    b,
    -(m[0]! * nx + m[3]! * ny + m[6]! * nz),
    -(m[1]! * nx + m[4]! * ny + m[7]! * nz),
    -(m[2]! * nx + m[5]! * ny + m[8]! * nz),
    slack,
    m[0]! * ux + m[3]! * uy + m[6]! * uz,
    m[1]! * ux + m[4]! * uy + m[7]! * uz,
    m[2]! * ux + m[5]! * uy + m[8]! * uz,
    ux * sx + uy * sy + uz * sz,
    m[0]! * vx + m[3]! * vy + m[6]! * vz,
    m[1]! * vx + m[4]! * vy + m[7]! * vz,
    m[2]! * vx + m[5]! * vy + m[8]! * vz,
    vx * sx + vy * sy + vz * sz,
    second,
  );
  if (sizeB === 1) {
    if (!settled) move(second[0]!, second[1]!);
    return;
  }

  let u: number, v: number;
  if (sizeA === 2 || sizeB === 2) {
    const line: Float64Array = sizeA === 2 ? first : second;
    const area: Float64Array = sizeA === 2 ? second : first;
    const size: number = sizeA === 2 ? sizeB : sizeA;
    const du: number = line[2]! - line[0]!, dv: number = line[3]! - line[1]!;
    let from: number = 0, to: number = 1;
    if (size === 2) {
      const eu: number = area[2]! - area[0]!, ev: number = area[3]! - area[1]!;
      const square: number = du * du + dv * dv;
      // Edges that cross meet in one point.
      const turn: number = du * ev - dv * eu;
      if (
        Math.abs(turn) >
        SEPARATION_SHARE * Math.sqrt(square * (eu * eu + ev * ev))
      ) {
        if (settled) return;
        const cross: number = ((area[0]! -
          line[0]!) * ev -
          (area[1]! -
          line[1]!) * eu) /
          turn;
        const held: number = Math.max(0, Math.min(1, cross));
        return move(line[0]! + held * du, line[1]! + held * dv);
      }
      const one: number = ((area[0]! -
        line[0]!) * du +
        (area[1]! -
        line[1]!) * dv) /
        square;
      const two: number = ((area[2]! -
        line[0]!) * du +
        (area[3]! -
        line[1]!) * dv) /
        square;
      from = Math.max(from, Math.min(one, two));
      to = Math.min(to, Math.max(one, two));
    } else {
      const turn: number = area === second ? -1 : 1;
      for (let i: number = 0; i < size; ++i) {
        const j: number = i + 1 < size ? i + 1 : 0;
        const eu: number = turn *
          (area[2 *
          j]! -
          area[2 *
          i]!), ev: number = turn *
          (area[2 * j +
          1]! -
          area[2 * i +
          1]!);
        const inside: number = eu * (line[1]! -
          area[2 * i +
          1]!) -
          ev * (line[0]! -
          area[2 *
          i]!);
        const rate: number = eu * dv - ev * du;
        if (rate > 0) from = Math.max(from, -inside / rate);
        else if (rate < 0) to = Math.min(to, -inside / rate);
      }
    }
    // Rounding can part features that only touch.
    if (from > to) {
      if (settled) return;
      from = Math.max(0, Math.min(1, (from + to) / 2));
      to = from;
    }
    u = line[0]! + (from + to) / 2 * du;
    v = line[1]! + (from + to) / 2 * dv;
    share(1, (to - from) * Math.sqrt(du * du + dv * dv));
  } else {
    // Cut A's face by each side of B's, which runs clockwise seen along A's
    // normal (Sutherland and Hodgman, 1974).
    let subject: Float64Array = first, target: Float64Array = spare;
    let size: number = sizeA;
    for (let i: number = 0; i < sizeB; ++i) {
      const j: number = i + 1 < sizeB ? i + 1 : 0;
      const pu: number = second[2 * i]!, pv: number = second[2 * i + 1]!;
      const eu: number = pu -
        second[2 *
        j]!, ev: number = pv -
        second[2 * j +
        1]!;
      let kept: number = 0;
      let last: number = 2 * (size - 1);
      let before: number = eu * (subject[last +
        1]! -
        pv) -
        ev * (subject[last]! -
        pu);
      for (let k: number = 0; k < 2 * size; k += 2) {
        const now: number = eu * (subject[k +
          1]! -
          pv) -
          ev * (subject[k]! -
          pu);
        if ((now > 0 && before < 0) || (now < 0 && before > 0)) {
          const share: number = before / (before - now);
          target[kept++] =
            subject[last]! + share * (subject[k]! -
            subject[last]!);
          target[kept++] =
            subject[last +
            1]! + share * (subject[k +
            1]! -
            subject[last +
            1]!);
        }
        if (now >= 0) {
          target[kept++] = subject[k]!;
          target[kept++] = subject[k + 1]!;
        }
        last = k;
        before = now;
      }
      if (kept === 0) {
        // Rounding, or the polygon in a disc, can part faces that only touch. What was left before this side is as near as the rounding.
        if (settled) return;
        break;
      }
      size = kept / 2;
      const next: Float64Array = target;
      target = subject;
      subject = next;
    }
    const area: number = readPolygonMiddle(subject, size, target);
    u = target[0]!;
    v = target[1]!;
    let across: number = 0;
    for (let k: number = 0; k < 2 * size; k += 2)
      across =
        Math.max(across, Math.abs(subject[k]! - u), Math.abs(subject[k + 1]! - v));
    // An area that rounding has left of an edge is that edge.
    if (area > slack * across) share(2, area);
    else share(1, 2 * across);
  }
  move(u, v);

  function move(alongU: number, alongV: number): void {
    found[4] = ox + alongU * ux + alongV * vx;
    found[5] = oy + alongU * uy + alongV * vy;
    found[6] = oz + alongU * uz + alongV * vz;
  }
  function share(dimension: number, measure: number): void {
    if (dimension === 1 && measure <= slack) return;
    shared[0] = dimension;
    shared[1] = measure;
  }
}
