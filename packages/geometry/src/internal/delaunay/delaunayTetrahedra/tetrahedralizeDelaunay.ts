import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { insphere } from "../../binary64/insphere";
import { orient3d } from "../../binary64/orient3d";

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
  const exact: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(n);
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    exact[i] = { x: p.x, y: p.y, z: p.z };
  }
  if (n < 4) return { tetrahedra: [], points: exact };

  const px: Float64Array = new Float64Array(n + 4);
  const py: Float64Array = new Float64Array(n + 4);
  const pz: Float64Array = new Float64Array(n + 4);
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector3 = exact[i]!;
    px[i] = p.x;
    py[i] = p.y;
    pz[i] = p.z;
    cx += p.x;
    cy += p.y;
    cz += p.z;
  }
  cx /= n;
  cy /= n;
  cz /= n;
  let radius: number = Number.MIN_VALUE;
  for (let i: number = 0; i < n; ++i) {
    const dx: number = px[i]! - cx;
    const dy: number = py[i]! - cy;
    const dz: number = pz[i]! - cz;
    const ax: number = dx < 0 ? -dx : dx;
    const ay: number = dy < 0 ? -dy : dy;
    const az: number = dz < 0 ? -dz : dz;
    const maxA: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
    const dist: number =
      maxA === 0
        ? 0
        : maxA > 1e-150 && maxA < 1e150
          ? Math.sqrt(dx * dx + dy * dy + dz * dz)
          : Math.hypot(dx, dy, dz);
    if (dist > radius) radius = dist;
  }

  // A regular tetrahedron whose inscribed sphere, a third of its
  // circumradius, holds every point with room: circumradius 9 r gives an
  // insphere of 3 r.
  const step: number = (9 * radius) / Math.sqrt(3);
  px[n] = cx + step;
  py[n] = cy + step;
  pz[n] = cz + step;
  px[n + 1] = cx + step;
  py[n + 1] = cy - step;
  pz[n + 1] = cz - step;
  px[n + 2] = cx - step;
  py[n + 2] = cy + step;
  pz[n + 2] = cz - step;
  px[n + 3] = cx - step;
  py[n + 3] = cy - step;
  pz[n + 3] = cz + step;

  // Flat storage of active tetrahedra (4 oriented vertex indices per cell,
  // guaranteed `orient3d(c0, c1, c2, c3) <= 0`). `cellNonFlat[c]` records
  // whether `orient3d < 0` so flat cells never claim to circumscribe a point.
  // `cellSphere` stores a conservative outer circumsphere `(ox, oy, oz, r2Bound)`
  // (with `r2Bound = Infinity` for ill-conditioned cells) to reject exterior
  // points in O(1) before calling exact Shewchuk `insphere`.
  let cellCap: number = Math.max(64, n * 8);
  let cells: Int32Array = new Int32Array(cellCap * 4);
  let cellNonFlat: Uint8Array = new Uint8Array(cellCap);
  let cellSphere: Float64Array = new Float64Array(cellCap * 4);
  let cellCount: number = 0;

  let keptCap: number = cellCap;
  let kept: Int32Array = new Int32Array(keptCap * 4);
  let keptNonFlat: Uint8Array = new Uint8Array(keptCap);
  let keptSphere: Float64Array = new Float64Array(keptCap * 4);

  let badCap: number = 64;
  let bad: Int32Array = new Int32Array(badCap * 4);
  let badNonFlat: Uint8Array = new Uint8Array(badCap);

  // Reusable open-addressing hash table for O(F) interior cavity face cancellation.
  let htSize: number = 128;
  let htStamp: Int32Array = new Int32Array(htSize);
  let htSlotEntry: Int32Array = new Int32Array(htSize);
  let stamp: number = 0;

  let faceCap: number = 128;
  let faceLow: Int32Array = new Int32Array(faceCap);
  let faceMid: Int32Array = new Int32Array(faceCap);
  let faceHigh: Int32Array = new Int32Array(faceCap);
  let faceC0: Int32Array = new Int32Array(faceCap);
  let faceC1: Int32Array = new Int32Array(faceCap);
  let faceC2: Int32Array = new Int32Array(faceCap);
  let faceOppSign: Int8Array = new Int8Array(faceCap);
  let faceCount: Int32Array = new Int32Array(faceCap);

  let boundaryCap: number = 128;
  let boundary: Int32Array = new Int32Array(boundaryCap * 3);

  function appendOriented(
    target: Int32Array,
    targetNonFlat: Uint8Array,
    targetSphere: Float64Array,
    slot: number,
    a: number,
    b: number,
    c: number,
    d: number,
  ): void {
    const ax: number = px[a]!;
    const ay: number = py[a]!;
    const az: number = pz[a]!;
    const bx: number = px[b]!;
    const by: number = py[b]!;
    const bz: number = pz[b]!;
    const cx0: number = px[c]!;
    const cy0: number = py[c]!;
    const cz0: number = pz[c]!;
    const dx: number = px[d]!;
    const dy: number = py[d]!;
    const dz: number = pz[d]!;
    const orient: number = orient3d(
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      cx0,
      cy0,
      cz0,
      dx,
      dy,
      dz,
    );
    const base: number = slot * 4;
    if (orient <= 0) {
      target[base] = a;
      target[base + 1] = b;
      target[base + 2] = c;
      target[base + 3] = d;
    } else {
      target[base] = b;
      target[base + 1] = a;
      target[base + 2] = c;
      target[base + 3] = d;
    }
    if (orient === 0) {
      targetNonFlat[slot] = 0;
      targetSphere[base + 3] = Infinity;
      return;
    }
    targetNonFlat[slot] = 1;
    // Conservative circumsphere outer bound for O(1) rejection before exact insphere.
    const rbx: number = bx - ax;
    const rby: number = by - ay;
    const rbz: number = bz - az;
    const rcx: number = cx0 - ax;
    const rcy: number = cy0 - ay;
    const rcz: number = cz0 - az;
    const rdx: number = dx - ax;
    const rdy: number = dy - ay;
    const rdz: number = dz - az;
    const b2: number = rbx * rbx + rby * rby + rbz * rbz;
    const c2: number = rcx * rcx + rcy * rcy + rcz * rcz;
    const d2: number = rdx * rdx + rdy * rdy + rdz * rdz;
    const maxL2: number = b2 > c2 ? (b2 > d2 ? b2 : d2) : c2 > d2 ? c2 : d2;
    const cdx: number = rcy * rdz - rcz * rdy;
    const cdy: number = rcz * rdx - rcx * rdz;
    const cdz: number = rcx * rdy - rcy * rdx;
    const det: number = rbx * cdx + rby * cdy + rbz * cdz;
    const absDet: number = det < 0 ? -det : det;
    if (
      maxL2 > 1e-200 &&
      maxL2 < 1e200 &&
      absDet > 1e-6 * maxL2 * Math.sqrt(maxL2)
    ) {
      const dbx: number = rdy * rbz - rdz * rby;
      const dby: number = rdz * rbx - rdx * rbz;
      const dbz: number = rdx * rby - rdy * rbx;
      const bcx: number = rby * rcz - rbz * rcy;
      const bcy: number = rbz * rcx - rbx * rcz;
      const bcz: number = rbx * rcy - rby * rcx;
      const inv2Det: number = 0.5 / det;
      const ux: number = (b2 * cdx + c2 * dbx + d2 * bcx) * inv2Det;
      const uy: number = (b2 * cdy + c2 * dby + d2 * bcy) * inv2Det;
      const uz: number = (b2 * cdz + c2 * dbz + d2 * bcz) * inv2Det;
      const r2: number = ux * ux + uy * uy + uz * uz;
      if (r2 < 1e200) {
        const ox: number = ax + ux;
        const oy: number = ay + uy;
        const oz: number = az + uz;
        const r: number = Math.sqrt(r2);
        const scale: number =
          r +
          Math.sqrt(maxL2) +
          (ox < 0 ? -ox : ox) +
          (oy < 0 ? -oy : oy) +
          (oz < 0 ? -oz : oz);
        const rBound: number = r + 1e-5 * scale + 1e-12;
        targetSphere[base] = ox;
        targetSphere[base + 1] = oy;
        targetSphere[base + 2] = oz;
        targetSphere[base + 3] = rBound * rBound;
        return;
      }
    }
    targetSphere[base] = 0;
    targetSphere[base + 1] = 0;
    targetSphere[base + 2] = 0;
    targetSphere[base + 3] = Infinity;
  }

  appendOriented(cells, cellNonFlat, cellSphere, 0, n, n + 1, n + 2, n + 3);
  cellCount = 1;

  for (let i: number = 0; i < n; ++i) {
    const qx: number = px[i]!;
    const qy: number = py[i]!;
    const qz: number = pz[i]!;
    let badCount: number = 0;
    let keptCount: number = 0;

    if (keptCap < cellCount) {
      while (keptCap < cellCount) keptCap *= 2;
      kept = new Int32Array(keptCap * 4);
      keptNonFlat = new Uint8Array(keptCap);
      keptSphere = new Float64Array(keptCap * 4);
    }

    for (let c: number = 0; c < cellCount; ++c) {
      const base: number = c * 4;
      const c0: number = cells[base]!;
      const c1: number = cells[base + 1]!;
      const c2: number = cells[base + 2]!;
      const c3: number = cells[base + 3]!;
      let inside: boolean = false;
      if (cellNonFlat[c] === 1) {
        const dxq: number = qx - cellSphere[base]!;
        const dyq: number = qy - cellSphere[base + 1]!;
        const dzq: number = qz - cellSphere[base + 2]!;
        if (dxq * dxq + dyq * dyq + dzq * dzq <= cellSphere[base + 3]!) {
          inside =
            insphere(
              px[c0]!,
              py[c0]!,
              pz[c0]!,
              px[c1]!,
              py[c1]!,
              pz[c1]!,
              px[c2]!,
              py[c2]!,
              pz[c2]!,
              px[c3]!,
              py[c3]!,
              pz[c3]!,
              qx,
              qy,
              qz,
            ) < 0;
        }
      }
      if (inside) {
        if (badCount === badCap) {
          badCap *= 2;
          const grown: Int32Array = new Int32Array(badCap * 4);
          grown.set(bad.subarray(0, badCount * 4));
          bad = grown;
          const grownF: Uint8Array = new Uint8Array(badCap);
          grownF.set(badNonFlat.subarray(0, badCount));
          badNonFlat = grownF;
        }
        const bBase: number = badCount * 4;
        bad[bBase] = c0;
        bad[bBase + 1] = c1;
        bad[bBase + 2] = c2;
        bad[bBase + 3] = c3;
        badNonFlat[badCount] = 1;
        ++badCount;
      } else {
        const kBase: number = keptCount * 4;
        kept[kBase] = c0;
        kept[kBase + 1] = c1;
        kept[kBase + 2] = c2;
        kept[kBase + 3] = c3;
        keptNonFlat[keptCount] = cellNonFlat[c]!;
        keptSphere[kBase] = cellSphere[base]!;
        keptSphere[kBase + 1] = cellSphere[base + 1]!;
        keptSphere[kBase + 2] = cellSphere[base + 2]!;
        keptSphere[kBase + 3] = cellSphere[base + 3]!;
        ++keptCount;
      }
    }
    if (badCount === 0) continue;

    // Extract boundary faces in O(F) and expand across any cospherical/coplanar
    // face that is not strictly visible from `i`, guaranteeing every new cell
    // has strictly positive exact volume.
    let boundaryCount: number = 0;
    for (;;) {
      const maxFaces: number = badCount * 4;
      if (faceCap < maxFaces) {
        while (faceCap < maxFaces) faceCap *= 2;
        faceLow = new Int32Array(faceCap);
        faceMid = new Int32Array(faceCap);
        faceHigh = new Int32Array(faceCap);
        faceC0 = new Int32Array(faceCap);
        faceC1 = new Int32Array(faceCap);
        faceC2 = new Int32Array(faceCap);
        faceOppSign = new Int8Array(faceCap);
        faceCount = new Int32Array(faceCap);
      }
      if (htSize < maxFaces * 2) {
        while (htSize < maxFaces * 2) htSize *= 2;
        htStamp = new Int32Array(htSize);
        htSlotEntry = new Int32Array(htSize);
        stamp = 0;
      }
      ++stamp;
      if (stamp === 0x7fffffff) {
        htStamp.fill(0);
        stamp = 1;
      }
      const htMask: number = htSize - 1;
      let uniqueFaces: number = 0;

      for (let b: number = 0; b < badCount; ++b) {
        const bBase: number = b * 4;
        const t0: number = bad[bBase]!;
        const t1: number = bad[bBase + 1]!;
        const t2: number = bad[bBase + 2]!;
        const t3: number = bad[bBase + 3]!;
        const cellSign: number = badNonFlat[b] === 1 ? -1 : 0;
        for (let side: number = 0; side < 4; ++side) {
          let fa: number;
          let fb: number;
          let fc: number;
          let oppSign: number;
          if (side === 0) {
            fa = t0;
            fb = t1;
            fc = t2;
            oppSign = cellSign;
          } else if (side === 1) {
            fa = t0;
            fb = t1;
            fc = t3;
            oppSign = -cellSign;
          } else if (side === 2) {
            fa = t0;
            fb = t2;
            fc = t3;
            oppSign = cellSign;
          } else {
            fa = t1;
            fb = t2;
            fc = t3;
            oppSign = -cellSign;
          }
          // Sort (fa, fb, fc) into (low, mid, high) without allocating arrays.
          let low: number = fa;
          let mid: number = fb;
          let high: number = fc;
          if (low > mid) {
            const tmp: number = low;
            low = mid;
            mid = tmp;
          }
          if (mid > high) {
            const tmp: number = mid;
            mid = high;
            high = tmp;
          }
          if (low > mid) {
            const tmp: number = low;
            low = mid;
            mid = tmp;
          }
          let h: number =
            Math.imul(low, 0x9e3779b1) ^
            Math.imul(mid, 0x85ebca6b) ^
            Math.imul(high, 0xc2b2ae35);
          h ^= h >>> 16;
          let slot: number = h & htMask;
          while (htStamp[slot] === stamp) {
            const e: number = htSlotEntry[slot]!;
            if (
              faceLow[e] === low &&
              faceMid[e] === mid &&
              faceHigh[e] === high
            ) {
              faceCount[e] = faceCount[e]! + 1;
              slot = -1;
              break;
            }
            slot = (slot + 1) & htMask;
          }
          if (slot !== -1) {
            const e: number = uniqueFaces++;
            htStamp[slot] = stamp;
            htSlotEntry[slot] = e;
            faceLow[e] = low;
            faceMid[e] = mid;
            faceHigh[e] = high;
            faceC0[e] = fa;
            faceC1[e] = fb;
            faceC2[e] = fc;
            faceOppSign[e] = oppSign;
            faceCount[e] = 1;
          }
        }
      }

      let expanded: boolean = false;
      boundaryCount = 0;
      for (let e: number = 0; e < uniqueFaces; ++e) {
        if (faceCount[e] !== 1) continue;
        const c0: number = faceC0[e]!;
        const c1: number = faceC1[e]!;
        const c2: number = faceC2[e]!;
        const oppSign: number = faceOppSign[e]!;
        const pSign: number = orient3d(
          px[c0]!,
          py[c0]!,
          pz[c0]!,
          px[c1]!,
          py[c1]!,
          pz[c1]!,
          px[c2]!,
          py[c2]!,
          pz[c2]!,
          qx,
          qy,
          qz,
        );
        // `i` must lie strictly on the same side of the face as the removed
        // tetrahedron's opposite vertex (`pSign` same strict sign as `oppSign`).
        if ((oppSign < 0 && pSign < 0) || (oppSign > 0 && pSign > 0)) {
          if (boundaryCount === boundaryCap) {
            boundaryCap *= 2;
            const grown: Int32Array = new Int32Array(boundaryCap * 3);
            grown.set(boundary.subarray(0, boundaryCount * 3));
            boundary = grown;
          }
          const out: number = boundaryCount * 3;
          boundary[out] = c0;
          boundary[out + 1] = c1;
          boundary[out + 2] = c2;
          ++boundaryCount;
        } else {
          const low: number = faceLow[e]!;
          const mid: number = faceMid[e]!;
          const high: number = faceHigh[e]!;
          let adjIndex: number = -1;
          for (let k: number = 0; k < keptCount; ++k) {
            const kBase: number = k * 4;
            let matches: number = 0;
            const v0: number = kept[kBase]!;
            const v1: number = kept[kBase + 1]!;
            const v2: number = kept[kBase + 2]!;
            const v3: number = kept[kBase + 3]!;
            if (v0 === low || v0 === mid || v0 === high) ++matches;
            if (v1 === low || v1 === mid || v1 === high) ++matches;
            if (v2 === low || v2 === mid || v2 === high) ++matches;
            if (v3 === low || v3 === mid || v3 === high) ++matches;
            if (matches === 3) {
              adjIndex = k;
              break;
            }
          }
          if (adjIndex >= 0) {
            if (badCount === badCap) {
              badCap *= 2;
              const grown: Int32Array = new Int32Array(badCap * 4);
              grown.set(bad.subarray(0, badCount * 4));
              bad = grown;
              const grownF: Uint8Array = new Uint8Array(badCap);
              grownF.set(badNonFlat.subarray(0, badCount));
              badNonFlat = grownF;
            }
            const aBase: number = adjIndex * 4;
            const bBase: number = badCount * 4;
            bad[bBase] = kept[aBase]!;
            bad[bBase + 1] = kept[aBase + 1]!;
            bad[bBase + 2] = kept[aBase + 2]!;
            bad[bBase + 3] = kept[aBase + 3]!;
            badNonFlat[badCount] = keptNonFlat[adjIndex]!;
            ++badCount;
            // Shift kept left by 1 cell to preserve exact cell order.
            kept.copyWithin(aBase, aBase + 4, keptCount * 4);
            keptNonFlat.copyWithin(adjIndex, adjIndex + 1, keptCount);
            keptSphere.copyWithin(aBase, aBase + 4, keptCount * 4);
            --keptCount;
            expanded = true;
            break;
          }
        }
      }
      if (!expanded) break;
    }

    const nextCount: number = keptCount + boundaryCount;
    if (keptCap < nextCount) {
      while (keptCap < nextCount) keptCap *= 2;
      const grownK: Int32Array = new Int32Array(keptCap * 4);
      const grownF: Uint8Array = new Uint8Array(keptCap);
      const grownS: Float64Array = new Float64Array(keptCap * 4);
      grownK.set(kept.subarray(0, keptCount * 4));
      grownF.set(keptNonFlat.subarray(0, keptCount));
      grownS.set(keptSphere.subarray(0, keptCount * 4));
      kept = grownK;
      keptNonFlat = grownF;
      keptSphere = grownS;
    }
    for (let f: number = 0; f < boundaryCount; ++f) {
      const fBase: number = f * 3;
      appendOriented(
        kept,
        keptNonFlat,
        keptSphere,
        keptCount + f,
        boundary[fBase]!,
        boundary[fBase + 1]!,
        boundary[fBase + 2]!,
        i,
      );
    }

    // Swap active and kept buffers with zero array reallocation.
    const tmpCells: Int32Array = cells;
    cells = kept;
    kept = tmpCells;
    const tmpNonFlat: Uint8Array = cellNonFlat;
    cellNonFlat = keptNonFlat;
    keptNonFlat = tmpNonFlat;
    const tmpSphere: Float64Array = cellSphere;
    cellSphere = keptSphere;
    keptSphere = tmpSphere;
    const tmpCap: number = cellCap;
    cellCap = keptCap;
    keptCap = tmpCap;
    cellCount = nextCount;
  }

  const tetrahedra: Array<[number, number, number, number]> = [];
  for (let c: number = 0; c < cellCount; ++c) {
    const base: number = c * 4;
    const c0: number = cells[base]!;
    const c1: number = cells[base + 1]!;
    const c2: number = cells[base + 2]!;
    const c3: number = cells[base + 3]!;
    if (c0 < n && c1 < n && c2 < n && c3 < n)
      tetrahedra.push([c0, c1, c2, c3]);
  }
  return { tetrahedra, points: exact };
}
