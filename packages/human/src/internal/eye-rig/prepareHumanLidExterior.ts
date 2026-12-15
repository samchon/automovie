import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHarmonicField } from "../skin-rig/IHumanHarmonicField";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";

/**
 * Extend lid and outer-face motions across the orbital skin patch.
 *
 * Uses the cotangent Dirichlet solve of PMP 1c0820b1 in globe coordinates
 * (latitude, elevation, radial clearance) combined with a precomputed scalar
 * harmonic coordinate `s = H(1, 0)` (Joshi et al. 2007, SIGGRAPH 2007) and
 * C¹ Hermite weights:
 *   - inner lid-shelf field: `H(u_inner, 0) * s * (3 - 2s)`
 *   - outer orbital-rim field: `H(0, u_outer) * (1 - s) * (1 + 2s)`
 *
 * For constant boundary fields this yields `3s² - 2s³` and `1 - 3s² + 2s³`,
 * preserving exact partition of unity, the maximum principle (zero globe
 * overshoot), linear superposition between direct cheek/lid channels and
 * driven lid keys, and C¹ zero normal-derivative across the zig-zag spherical
 * outer orbital boundary.
 *
 * Precomputes flat inner/outer boundary edge tables, Hermite weights and
 * reusable RHS scratch buffers once per eye so all 36+ lid/gaze keys avoid
 * repeated `Map`/`Set` lookups and per-key `Float64Array` allocations while
 * preserving exact floating-point accumulation order.
 *
 * @param side Eye at rest.
 * @param positions Whole skin in metres.
 * @param points Shelf and lining in eye coordinates.
 * @param face Free vertices with rest latitude, elevation and gap.
 * @param coincident Canonical vertex of each weld.
 * @param field Cotangent system for the free facial patch.
 * @returns Coupled projection and outer-channel harmonic extension.
 */
export function prepareHumanLidExterior(
  side: IHumanLidRig.ISide,
  positions: ArrayLike<number>,
  points: ReadonlyMap<number, IHumanLidPoint>,
  face: ReadonlyMap<number, AutoMovieVector3Tuple>,
  coincident: Int32Array,
  field: IHumanHarmonicField,
): {
  project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void;
  extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple>;
} {
  // Compact inner and outer boundary vertices and pre-split boundary edges
  // once in exact `field.boundary` visitation order.
  const innerVertsList: number[] = [];
  const innerLatList: number[] = [];
  const innerElevList: number[] = [];
  const innerGapList: number[] = [];
  const innerSlotOf: Map<number, number> = new Map();

  const outerVertsList: number[] = [];
  const outerLatList: number[] = [];
  const outerElevList: number[] = [];
  const outerGapList: number[] = [];
  const outerRestList: number[] = [];
  const outerSlotOf: Map<number, number> = new Map();

  const inEdgeRowList: number[] = [];
  const inEdgeSlotList: number[] = [];
  const inEdgeWeightList: number[] = [];
  const outEdgeRowList: number[] = [];
  const outEdgeSlotList: number[] = [];
  const outEdgeWeightList: number[] = [];

  const nUnknowns: number = field.nodes.length;
  const coordRhs: Float64Array = new Float64Array(nUnknowns);

  field.boundary((row: number, v: number, w: number): void => {
    let slot: number | undefined = innerSlotOf.get(v);
    if (slot !== undefined) {
      inEdgeRowList.push(row);
      inEdgeSlotList.push(slot);
      inEdgeWeightList.push(w);
      coordRhs[row] = coordRhs[row]! + w;
      return;
    }
    slot = outerSlotOf.get(v);
    if (slot !== undefined) {
      outEdgeRowList.push(row);
      outEdgeSlotList.push(slot);
      outEdgeWeightList.push(w);
      return;
    }
    const anchor: IHumanLidPoint | undefined = points.get(v);
    if (anchor !== undefined) {
      slot = innerVertsList.length;
      innerSlotOf.set(v, slot);
      innerVertsList.push(v);
      innerLatList.push(anchor.latitude);
      innerElevList.push(anchor.elevation);
      innerGapList.push(anchor.gap);
      inEdgeRowList.push(row);
      inEdgeSlotList.push(slot);
      inEdgeWeightList.push(w);
      coordRhs[row] = coordRhs[row]! + w;
      return;
    }
    slot = outerVertsList.length;
    outerSlotOf.set(v, slot);
    outerVertsList.push(v);
    const px: number = positions[3 * v]! - side.centre[0];
    const py: number = positions[3 * v + 1]! - side.centre[1];
    const pz: number = positions[3 * v + 2]! - side.centre[2];
    outerRestList.push(px, py, pz);
    outerLatList.push(Math.atan2(pz, Math.hypot(px, py)));
    outerElevList.push(Math.atan2(py, px));
    outerGapList.push(Math.hypot(px, py, pz) - side.radius(px, py, pz));
    outEdgeRowList.push(row);
    outEdgeSlotList.push(slot);
    outEdgeWeightList.push(w);
  });

  const innerCount: number = innerVertsList.length;
  const innerVerts: Int32Array = Int32Array.from(innerVertsList);
  const innerLat: Float64Array = Float64Array.from(innerLatList);
  const innerElev: Float64Array = Float64Array.from(innerElevList);
  const innerGap: Float64Array = Float64Array.from(innerGapList);

  const outerCount: number = outerVertsList.length;
  const outerVerts: Int32Array = Int32Array.from(outerVertsList);
  const outerLat: Float64Array = Float64Array.from(outerLatList);
  const outerElev: Float64Array = Float64Array.from(outerElevList);
  const outerGap: Float64Array = Float64Array.from(outerGapList);
  const outerRest: Float64Array = Float64Array.from(outerRestList);

  const inEdgeCount: number = inEdgeRowList.length;
  const inEdgeRow: Int32Array = Int32Array.from(inEdgeRowList);
  const inEdgeSlot: Int32Array = Int32Array.from(inEdgeSlotList);
  const inEdgeWeight: Float64Array = Float64Array.from(inEdgeWeightList);

  const outEdgeCount: number = outEdgeRowList.length;
  const outEdgeRow: Int32Array = Int32Array.from(outEdgeRowList);
  const outEdgeSlot: Int32Array = Int32Array.from(outEdgeSlotList);
  const outEdgeWeight: Float64Array = Float64Array.from(outEdgeWeightList);

  // Precompute scalar harmonic coordinate s = H(1 on inner shelf, 0 on outer rim)
  // and per-face-vertex Hermite blend weights once per eye.
  const harmonicCoord: Float64Array = field.solve(coordRhs);
  const faceCount: number = face.size;
  const faceVerts: Int32Array = new Int32Array(faceCount);
  const faceUnknown: Int32Array = new Int32Array(faceCount);
  const faceLat: Float64Array = new Float64Array(faceCount);
  const faceElev: Float64Array = new Float64Array(faceCount);
  const faceGap: Float64Array = new Float64Array(faceCount);
  const faceInW: Float64Array = new Float64Array(faceCount);
  const faceOutW: Float64Array = new Float64Array(faceCount);
  let fIdx: number = 0;
  for (const [v, coords] of face) {
    const unk: number = field.unknown[coincident[v]!]!;
    const s: number = Math.max(0, Math.min(1, harmonicCoord[unk]!));
    faceVerts[fIdx] = v;
    faceUnknown[fIdx] = unk;
    faceLat[fIdx] = coords[0];
    faceElev[fIdx] = coords[1];
    faceGap[fIdx] = coords[2];
    faceInW[fIdx] = s * (3 - 2 * s);
    faceOutW[fIdx] = (1 - s) * (1 + 2 * s);
    ++fIdx;
  }

  // Reusable per-call scratch buffers (safe for synchronous single-thread calls).
  const innerDeltaLat: Float64Array = new Float64Array(innerCount);
  const innerDeltaElev: Float64Array = new Float64Array(innerCount);
  const innerDeltaGap: Float64Array = new Float64Array(innerCount);
  const outerPresent: Uint8Array = new Uint8Array(outerCount);
  const outerDeltaLat: Float64Array = new Float64Array(outerCount);
  const outerDeltaElev: Float64Array = new Float64Array(outerCount);
  const outerDeltaGap: Float64Array = new Float64Array(outerCount);
  const latSum: Float64Array = new Float64Array(nUnknowns);
  const elevSum: Float64Array = new Float64Array(nUnknowns);
  const gapSum: Float64Array = new Float64Array(nUnknowns);

  function writeAngularDelta(
    slot: number,
    x: number,
    y: number,
    z: number,
    latitude: number,
    elevation: number,
    gap: number,
    radius: IHumanLidRig.ISide["radius"],
    outLat: Float64Array,
    outElev: Float64Array,
    outGap: Float64Array,
  ): void {
    // ROS angles a96224f9, shortest_angular_distance. Two atan2 readings
    // differ by at most one revolution, even across the rear axis.
    let turn: number = Math.atan2(y, x) - elevation;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    else if (turn <= -Math.PI) turn += 2 * Math.PI;
    outLat[slot] = Math.atan2(z, Math.hypot(x, y)) - latitude;
    outElev[slot] = turn;
    outGap[slot] = Math.hypot(x, y, z) - radius(x, y, z) - gap;
  }

  function solveInner(): [Float64Array, Float64Array, Float64Array] {
    latSum.fill(0);
    elevSum.fill(0);
    gapSum.fill(0);
    for (let e: number = 0; e < inEdgeCount; ++e) {
      const row: number = inEdgeRow[e]!;
      const slot: number = inEdgeSlot[e]!;
      const w: number = inEdgeWeight[e]!;
      latSum[row] = latSum[row]! + w * innerDeltaLat[slot]!;
      elevSum[row] = elevSum[row]! + w * innerDeltaElev[slot]!;
      gapSum[row] = gapSum[row]! + w * innerDeltaGap[slot]!;
    }
    return [field.solve(latSum), field.solve(elevSum), field.solve(gapSum)];
  }

  function solveOuter(): [Float64Array, Float64Array, Float64Array] {
    latSum.fill(0);
    elevSum.fill(0);
    gapSum.fill(0);
    for (let e: number = 0; e < outEdgeCount; ++e) {
      const slot: number = outEdgeSlot[e]!;
      if (outerPresent[slot] === 0) continue;
      const row: number = outEdgeRow[e]!;
      const w: number = outEdgeWeight[e]!;
      latSum[row] = latSum[row]! + w * outerDeltaLat[slot]!;
      elevSum[row] = elevSum[row]! + w * outerDeltaElev[slot]!;
      gapSum[row] = gapSum[row]! + w * outerDeltaGap[slot]!;
    }
    return [field.solve(latSum), field.solve(elevSum), field.solve(gapSum)];
  }

  function project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void {
    for (let s: number = 0; s < innerCount; ++s) {
      const v: number = innerVerts[s]!;
      const start: AutoMovieVector3Tuple = samples.get(v)!.point;
      const shift: AutoMovieVector3Tuple | undefined = carried.get(v)?.position;
      writeAngularDelta(
        s,
        start[0] + (shift?.[0] ?? 0),
        start[1] + (shift?.[1] ?? 0),
        start[2] + (shift?.[2] ?? 0),
        innerLat[s]!,
        innerElev[s]!,
        innerGap[s]!,
        radius,
        innerDeltaLat,
        innerDeltaElev,
        innerDeltaGap,
      );
    }
    let hasOuter: boolean = false;
    for (let s: number = 0; s < outerCount; ++s) {
      const v: number = outerVerts[s]!;
      const sample: IHumanLidSample | undefined = samples.get(v);
      const shift: AutoMovieVector3Tuple | undefined = carried.get(v)?.position;
      if (sample === undefined && shift === undefined) {
        outerPresent[s] = 0;
        continue;
      }
      outerPresent[s] = 1;
      hasOuter = true;
      const sx: number =
        sample !== undefined ? sample.point[0] : outerRest[3 * s]!;
      const sy: number =
        sample !== undefined ? sample.point[1] : outerRest[3 * s + 1]!;
      const sz: number =
        sample !== undefined ? sample.point[2] : outerRest[3 * s + 2]!;
      writeAngularDelta(
        s,
        sx + (shift?.[0] ?? 0),
        sy + (shift?.[1] ?? 0),
        sz + (shift?.[2] ?? 0),
        outerLat[s]!,
        outerElev[s]!,
        outerGap[s]!,
        radius,
        outerDeltaLat,
        outerDeltaElev,
        outerDeltaGap,
      );
    }
    const [inLat, inElev, inGap]: [Float64Array, Float64Array, Float64Array] =
      solveInner();
    const [outLat, outElev, outGap]: [
      Float64Array | null,
      Float64Array | null,
      Float64Array | null,
    ] = hasOuter ? solveOuter() : [null, null, null];
    for (let idx: number = 0; idx < faceCount; ++idx) {
      const v: number = faceVerts[idx]!;
      const i: number = faceUnknown[idx]!;
      const inW: number = faceInW[idx]!;
      const outW: number = faceOutW[idx]!;
      const a: number =
        faceLat[idx]! + inLat[i]! * inW + (outLat ? outLat[i]! * outW : 0);
      const b: number =
        faceElev[idx]! + inElev[i]! * inW + (outElev ? outElev[i]! * outW : 0);
      const c: number = inGap[i]! * inW + (outGap ? outGap[i]! * outW : 0);
      const cos: number = Math.cos(a);
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      const dx: number = cos * Math.cos(b);
      const dy: number = cos * Math.sin(b);
      const dz: number = Math.sin(a);
      const distance: number = radius(dx, dy, dz) + faceGap[idx]! + c;
      p[0] = dx * distance;
      p[1] = dy * distance;
      p[2] = dz * distance;
    }
  }

  function extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple> {
    let hasOuter: boolean = false;
    for (let s: number = 0; s < outerCount; ++s) {
      const v: number = outerVerts[s]!;
      const shift: AutoMovieVector3Tuple | undefined = carried.get(v);
      if (shift === undefined) {
        outerPresent[s] = 0;
        continue;
      }
      outerPresent[s] = 1;
      hasOuter = true;
      writeAngularDelta(
        s,
        outerRest[3 * s]! + shift[0],
        outerRest[3 * s + 1]! + shift[1],
        outerRest[3 * s + 2]! + shift[2],
        outerLat[s]!,
        outerElev[s]!,
        outerGap[s]!,
        side.radius,
        outerDeltaLat,
        outerDeltaElev,
        outerDeltaGap,
      );
    }
    const result: Map<number, AutoMovieVector3Tuple> = new Map();
    if (!hasOuter) return result;
    const [outLat, outElev, outGap]: [Float64Array, Float64Array, Float64Array] =
      solveOuter();
    const [cx, cy, cz]: readonly [number, number, number] = side.centre;
    for (let idx: number = 0; idx < faceCount; ++idx) {
      const v: number = faceVerts[idx]!;
      const i: number = faceUnknown[idx]!;
      const outW: number = faceOutW[idx]!;
      const a: number = faceLat[idx]! + outLat[i]! * outW;
      const b: number = faceElev[idx]! + outElev[i]! * outW;
      const cos: number = Math.cos(a);
      const dx: number = cos * Math.cos(b);
      const dy: number = cos * Math.sin(b);
      const dz: number = Math.sin(a);
      const distance: number =
        side.radius(dx, dy, dz) + faceGap[idx]! + outGap[i]! * outW;
      result.set(v, [
        cx + dx * distance - positions[3 * v]!,
        cy + dy * distance - positions[3 * v + 1]!,
        cz + dz * distance - positions[3 * v + 2]!,
      ]);
    }
    return result;
  }

  return { project, extend };
}
