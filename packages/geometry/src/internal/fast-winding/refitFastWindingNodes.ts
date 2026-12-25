import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { FWN_STRIDE } from "./FWN_STRIDE";
import type { IFastWindingBvh } from "./IFastWindingBvh";

const TRI_MOMENT_SCALE: number = 1 / 12;

/**
 * Refit node AABBs and order-2 solid-angle multipole moments (dipole, quadrupole, octupole)
 * bottom-up across a preorder Fast Winding Number BVH (Barill et al. SIGGRAPH 2018).
 *
 * When `partial`, `moved`, and `dirty` are provided, skips subtrees whose vertices did not
 * move since the prior refit.
 */
export function refitFastWindingNodes(
  bvh: IFastWindingBvh,
  triVerts: Int32Array,
  positions: ArrayLike<number>,
  nodeBounds: Float64Array,
  fwn: Float64Array,
  leafTri: Float64Array,
  partial: boolean = false,
  moved?: Uint8Array,
  dirty?: Uint8Array,
): void {
  for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
    const bo: number = 6 * i;
    const fo: number = FWN_STRIDE * i;
    const c: number = bvh.count[i]!;
    if (partial && moved !== undefined && dirty !== undefined) {
      let changed: number = 0;
      if (c > 0) {
        const first: number = bvh.start[i]!;
        for (let k: number = first; k < first + c; ++k) {
          const corner: number = 3 * bvh.order[k]!;
          changed =
            moved[triVerts[corner]!]! |
            moved[triVerts[corner + 1]!]! |
            moved[triVerts[corner + 2]!]!;
          if (changed !== 0) break;
        }
      } else changed = dirty[bvh.left[i]!]! | dirty[bvh.right[i]!]!;
      dirty[i] = changed;
      if (changed === 0) continue;
    }
    if (c > 0) {
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      let areaSum: number = 0;
      let apx: number = 0;
      let apy: number = 0;
      let apz: number = 0;
      let nxSum: number = 0;
      let nySum: number = 0;
      let nzSum: number = 0;
      const s: number = bvh.start[i]!;
      let lOff: number = 0;
      for (let k: number = s; k < s + c; ++k) {
        const t: number = bvh.order[k]!;
        const a: number = triVerts[3 * t]!;
        const b: number = triVerts[3 * t + 1]!;
        const ci: number = triVerts[3 * t + 2]!;
        const ax: number = positions[3 * a]!;
        const ay: number = positions[3 * a + 1]!;
        const az: number = positions[3 * a + 2]!;
        const bx: number = positions[3 * b]!;
        const by: number = positions[3 * b + 1]!;
        const bz: number = positions[3 * b + 2]!;
        const cx: number = positions[3 * ci]!;
        const cy: number = positions[3 * ci + 1]!;
        const cz: number = positions[3 * ci + 2]!;
        if (ax < minX) minX = ax;
        if (ax > maxX) maxX = ax;
        if (bx < minX) minX = bx;
        if (bx > maxX) maxX = bx;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (ay < minY) minY = ay;
        if (ay > maxY) maxY = ay;
        if (by < minY) minY = by;
        if (by > maxY) maxY = by;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (az < minZ) minZ = az;
        if (az > maxZ) maxZ = az;
        if (bz < minZ) minZ = bz;
        if (bz > maxZ) maxZ = bz;
        if (cz < minZ) minZ = cz;
        if (cz > maxZ) maxZ = cz;
        const nx: number =
          0.5 * ((by - ay) * (cz - az) - (bz - az) * (cy - ay));
        const ny: number =
          0.5 * ((bz - az) * (cx - ax) - (bx - ax) * (cz - az));
        const nz: number =
          0.5 * ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
        const n2: number = nx * nx + ny * ny + nz * nz;
        const area: number =
          n2 > 1e-200 && n2 < 1e200 ? Math.sqrt(n2) : hypotBinary64(nx, ny, nz);
        const px: number = (ax + bx + cx) / 3;
        const py: number = (ay + by + cy) / 3;
        const pz: number = (az + bz + cz) / 3;
        areaSum += area;
        apx += area * px;
        apy += area * py;
        apz += area * pz;
        nxSum += nx;
        nySum += ny;
        nzSum += nz;
        const dax: number = ax - px;
        const day: number = ay - py;
        const daz: number = az - pz;
        const dbx: number = bx - px;
        const dby: number = by - py;
        const dbz: number = bz - pz;
        const dcx: number = cx - px;
        const dcy: number = cy - py;
        const dcz: number = cz - pz;
        leafTri[lOff] = px;
        leafTri[lOff + 1] = py;
        leafTri[lOff + 2] = pz;
        leafTri[lOff + 3] = nx;
        leafTri[lOff + 4] = ny;
        leafTri[lOff + 5] = nz;
        leafTri[lOff + 6] =
          TRI_MOMENT_SCALE * (dax * dax + dbx * dbx + dcx * dcx);
        leafTri[lOff + 7] =
          TRI_MOMENT_SCALE * (day * day + dby * dby + dcy * dcy);
        leafTri[lOff + 8] =
          TRI_MOMENT_SCALE * (daz * daz + dbz * dbz + dcz * dcz);
        leafTri[lOff + 9] =
          TRI_MOMENT_SCALE * (dax * day + dbx * dby + dcx * dcy);
        leafTri[lOff + 10] =
          TRI_MOMENT_SCALE * (day * daz + dby * dbz + dcy * dcz);
        leafTri[lOff + 11] =
          TRI_MOMENT_SCALE * (daz * dax + dbz * dbx + dcz * dcx);
        lOff += 12;
      }
      nodeBounds[bo] = minX;
      nodeBounds[bo + 1] = minY;
      nodeBounds[bo + 2] = minZ;
      nodeBounds[bo + 3] = maxX;
      nodeBounds[bo + 4] = maxY;
      nodeBounds[bo + 5] = maxZ;
      const avgPx: number = areaSum > 0 ? apx / areaSum : 0.5 * (minX + maxX);
      const avgPy: number = areaSum > 0 ? apy / areaSum : 0.5 * (minY + maxY);
      const avgPz: number = areaSum > 0 ? apz / areaSum : 0.5 * (minZ + maxZ);
      let nxx: number = 0;
      let nyy: number = 0;
      let nzz: number = 0;
      let nxy: number = 0;
      let nyx: number = 0;
      let nyz: number = 0;
      let nzy: number = 0;
      let nzx: number = 0;
      let nxz: number = 0;
      let nxxx: number = 0;
      let nyyy: number = 0;
      let nzzz: number = 0;
      let sumP: number = 0;
      let m2xxy: number = 0;
      let m2xxz: number = 0;
      let m2yyz: number = 0;
      let m2yyx: number = 0;
      let m2zzx: number = 0;
      let m2zzy: number = 0;
      for (let off: number = 0; off < lOff; off += 12) {
        const dx: number = leafTri[off]! - avgPx;
        const dy: number = leafTri[off + 1]! - avgPy;
        const dz: number = leafTri[off + 2]! - avgPz;
        const nx: number = leafTri[off + 3]!;
        const ny: number = leafTri[off + 4]!;
        const nz: number = leafTri[off + 5]!;
        nxx += nx * dx;
        nyy += ny * dy;
        nzz += nz * dz;
        nxy += nx * dy;
        nyx += ny * dx;
        nyz += ny * dz;
        nzy += nz * dy;
        nzx += nz * dx;
        nxz += nx * dz;
        const sxx: number = leafTri[off + 6]! + dx * dx;
        const syy: number = leafTri[off + 7]! + dy * dy;
        const szz: number = leafTri[off + 8]! + dz * dz;
        const sxy: number = leafTri[off + 9]! + dx * dy;
        const syz: number = leafTri[off + 10]! + dy * dz;
        const szx: number = leafTri[off + 11]! + dz * dx;
        nxxx += nx * sxx;
        nyyy += ny * syy;
        nzzz += nz * szz;
        sumP += 2 * (nx * syz + ny * szx + nz * sxy);
        m2xxy += 2 * nx * sxy + ny * sxx;
        m2xxz += 2 * nx * szx + nz * sxx;
        m2yyz += 2 * ny * syz + nz * syy;
        m2yyx += 2 * ny * sxy + nx * syy;
        m2zzx += 2 * nz * szx + nx * szz;
        m2zzy += 2 * nz * syz + ny * szz;
      }
      const mdx: number = Math.max(avgPx - minX, maxX - avgPx);
      const mdy: number = Math.max(avgPy - minY, maxY - avgPy);
      const mdz: number = Math.max(avgPz - minZ, maxZ - avgPz);
      fwn[fo] = areaSum;
      fwn[fo + 1] = avgPx;
      fwn[fo + 2] = avgPy;
      fwn[fo + 3] = avgPz;
      fwn[fo + 4] = nxSum;
      fwn[fo + 5] = nySum;
      fwn[fo + 6] = nzSum;
      fwn[fo + 7] = nxx;
      fwn[fo + 8] = nyy;
      fwn[fo + 9] = nzz;
      fwn[fo + 10] = nxy;
      fwn[fo + 11] = nyx;
      fwn[fo + 12] = nyz;
      fwn[fo + 13] = nzy;
      fwn[fo + 14] = nzx;
      fwn[fo + 15] = nxz;
      fwn[fo + 16] = nxxx;
      fwn[fo + 17] = nyyy;
      fwn[fo + 18] = nzzz;
      fwn[fo + 19] = sumP;
      fwn[fo + 20] = m2xxy;
      fwn[fo + 21] = m2xxz;
      fwn[fo + 22] = m2yyz;
      fwn[fo + 23] = m2yyx;
      fwn[fo + 24] = m2zzx;
      fwn[fo + 25] = m2zzy;
      fwn[fo + 26] = mdx * mdx + mdy * mdy + mdz * mdz;
    } else {
      const li: number = bvh.left[i]!;
      const ri: number = bvh.right[i]!;
      const lb: number = 6 * li;
      const rb: number = 6 * ri;
      const minX: number = Math.min(nodeBounds[lb]!, nodeBounds[rb]!);
      const minY: number = Math.min(nodeBounds[lb + 1]!, nodeBounds[rb + 1]!);
      const minZ: number = Math.min(nodeBounds[lb + 2]!, nodeBounds[rb + 2]!);
      const maxX: number = Math.max(nodeBounds[lb + 3]!, nodeBounds[rb + 3]!);
      const maxY: number = Math.max(nodeBounds[lb + 4]!, nodeBounds[rb + 4]!);
      const maxZ: number = Math.max(nodeBounds[lb + 5]!, nodeBounds[rb + 5]!);
      nodeBounds[bo] = minX;
      nodeBounds[bo + 1] = minY;
      nodeBounds[bo + 2] = minZ;
      nodeBounds[bo + 3] = maxX;
      nodeBounds[bo + 4] = maxY;
      nodeBounds[bo + 5] = maxZ;
      const lf: number = FWN_STRIDE * li;
      const rf: number = FWN_STRIDE * ri;
      const lA: number = fwn[lf]!;
      const rA: number = fwn[rf]!;
      const areaSum: number = lA + rA;
      const avgPx: number =
        areaSum > 0
          ? (lA * fwn[lf + 1]! + rA * fwn[rf + 1]!) / areaSum
          : 0.5 * (minX + maxX);
      const avgPy: number =
        areaSum > 0
          ? (lA * fwn[lf + 2]! + rA * fwn[rf + 2]!) / areaSum
          : 0.5 * (minY + maxY);
      const avgPz: number =
        areaSum > 0
          ? (lA * fwn[lf + 3]! + rA * fwn[rf + 3]!) / areaSum
          : 0.5 * (minZ + maxZ);
      let nxx: number = fwn[lf + 7]! + fwn[rf + 7]!;
      let nyy: number = fwn[lf + 8]! + fwn[rf + 8]!;
      let nzz: number = fwn[lf + 9]! + fwn[rf + 9]!;
      let nxy: number = 0;
      let nyx: number = 0;
      let nyz: number = 0;
      let nzy: number = 0;
      let nzx: number = 0;
      let nxz: number = 0;
      let nxxx: number = fwn[lf + 16]! + fwn[rf + 16]!;
      let nyyy: number = fwn[lf + 17]! + fwn[rf + 17]!;
      let nzzz: number = fwn[lf + 18]! + fwn[rf + 18]!;
      let sumP: number = fwn[lf + 19]! + fwn[rf + 19]!;
      let m2xxy: number = fwn[lf + 20]! + fwn[rf + 20]!;
      let m2xxz: number = fwn[lf + 21]! + fwn[rf + 21]!;
      let m2yyz: number = fwn[lf + 22]! + fwn[rf + 22]!;
      let m2yyx: number = fwn[lf + 23]! + fwn[rf + 23]!;
      let m2zzx: number = fwn[lf + 24]! + fwn[rf + 24]!;
      let m2zzy: number = fwn[lf + 25]! + fwn[rf + 25]!;
      // Parallel-axis shift of child multipole moments to parent avgP.
      for (let ci: number = 0; ci < 2; ++ci) {
        const cf: number = ci === 0 ? lf : rf;
        const dx: number = fwn[cf + 1]! - avgPx;
        const dy: number = fwn[cf + 2]! - avgPy;
        const dz: number = fwn[cf + 3]! - avgPz;
        const nx: number = fwn[cf + 4]!;
        const ny: number = fwn[cf + 5]!;
        const nz: number = fwn[cf + 6]!;
        const cxx: number = fwn[cf + 7]!;
        const cyy: number = fwn[cf + 8]!;
        const czz: number = fwn[cf + 9]!;
        const cxy: number = fwn[cf + 10]!;
        const cyx: number = fwn[cf + 11]!;
        const cyz: number = fwn[cf + 12]!;
        const czy: number = fwn[cf + 13]!;
        const czx: number = fwn[cf + 14]!;
        const cxz: number = fwn[cf + 15]!;
        nxx += nx * dx;
        nyy += ny * dy;
        nzz += nz * dz;
        const txy: number = cxy + nx * dy;
        const tyx: number = cyx + ny * dx;
        const tyz: number = cyz + ny * dz;
        const tzy: number = czy + nz * dy;
        const tzx: number = czx + nz * dx;
        const txz: number = cxz + nx * dz;
        nxy += txy;
        nyx += tyx;
        nyz += tyz;
        nzy += tzy;
        nzx += tzx;
        nxz += txz;
        nxxx += 2 * dx * cxx + dx * dx * nx;
        nyyy += 2 * dy * cyy + dy * dy * ny;
        nzzz += 2 * dz * czz + dz * dz * nz;
        sumP +=
          dx * (cyz + czy + tyz + tzy) +
          dy * (czx + cxz + tzx + txz) +
          dz * (cxy + cyx + txy + tyx);
        m2xxy +=
          2 * (dy * cxx + dx * cxy + nx * dx * dy) +
          2 * cyx * dx +
          ny * dx * dx;
        m2xxz +=
          2 * (dz * cxx + dx * cxz + nx * dx * dz) +
          2 * czx * dx +
          nz * dx * dx;
        m2yyz +=
          2 * (dz * cyy + dy * cyz + ny * dy * dz) +
          2 * czy * dy +
          nz * dy * dy;
        m2yyx +=
          2 * (dx * cyy + dy * cyx + ny * dy * dx) +
          2 * cxy * dy +
          nx * dy * dy;
        m2zzx +=
          2 * (dx * czz + dz * czx + nz * dz * dx) +
          2 * cxz * dz +
          nx * dz * dz;
        m2zzy +=
          2 * (dy * czz + dz * czy + nz * dz * dy) +
          2 * cyz * dz +
          ny * dz * dz;
      }
      const mdx: number = Math.max(avgPx - minX, maxX - avgPx);
      const mdy: number = Math.max(avgPy - minY, maxY - avgPy);
      const mdz: number = Math.max(avgPz - minZ, maxZ - avgPz);
      fwn[fo] = areaSum;
      fwn[fo + 1] = avgPx;
      fwn[fo + 2] = avgPy;
      fwn[fo + 3] = avgPz;
      fwn[fo + 4] = fwn[lf + 4]! + fwn[rf + 4]!;
      fwn[fo + 5] = fwn[lf + 5]! + fwn[rf + 5]!;
      fwn[fo + 6] = fwn[lf + 6]! + fwn[rf + 6]!;
      fwn[fo + 7] = nxx;
      fwn[fo + 8] = nyy;
      fwn[fo + 9] = nzz;
      fwn[fo + 10] = nxy;
      fwn[fo + 11] = nyx;
      fwn[fo + 12] = nyz;
      fwn[fo + 13] = nzy;
      fwn[fo + 14] = nzx;
      fwn[fo + 15] = nxz;
      fwn[fo + 16] = nxxx;
      fwn[fo + 17] = nyyy;
      fwn[fo + 18] = nzzz;
      fwn[fo + 19] = sumP;
      fwn[fo + 20] = m2xxy;
      fwn[fo + 21] = m2xxz;
      fwn[fo + 22] = m2yyz;
      fwn[fo + 23] = m2yyx;
      fwn[fo + 24] = m2zzx;
      fwn[fo + 25] = m2zzy;
      fwn[fo + 26] = mdx * mdx + mdy * mdy + mdz * mdz;
    }
  }
}
