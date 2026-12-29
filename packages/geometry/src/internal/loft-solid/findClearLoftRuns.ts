import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftClearRun } from "./ILoftClearRun";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { enterLoftFrame } from "./enterLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { loftBoxDistance } from "./loftBoxDistance";
import { measureLoftRoom } from "./measureLoftRoom";
import { pruneLoftComposition } from "./pruneLoftComposition";

/** Reserved clear rings on each side of a skipped core for complete sacrificial DC stars. */
const OVERLAP_RINGS: number = 3;

/** Minimum number of rings inside the skipped core before replacing ordinary DC. */
const MIN_CORE_RINGS: number = 4;

/** Maximum allowed dihedral turn between consecutive grid samples inside a clear run. */
const CLEAR_MAX_TURN: number = cosBinary64(30 * DEG2RAD);

/**
 * Certify complete off-plane clear axial runs of single placed loft parts.
 *
 * Each certified band is pruned from the composition root with its swept AABB
 * spread and full ancestor blend/gap/cut reach, verified to carry full share
 * (`holds === 1`), zero fold, regular strictly increasing chart coordinates,
 * single-sheet self-separation on its own solid, and strict separation from the
 * `x = 0` mirror plane when `symmetric` is true.
 */
export function findClearLoftRuns(
  rooted: ILoftComposition,
  placed: readonly ILoftComposition.IPart[],
  symmetric: boolean,
  unit: number,
  chartsOf?: (owner: number) => Float64Array,
  precomputedSolids?: readonly ILoftSolid[],
  precomputedBoxes?: Float64Array,
): ILoftClearRun[] {
  const runs: ILoftClearRun[] = [];
  const partCount: number = placed.length;
  if (partCount === 0) return runs;

  const solids: readonly ILoftSolid[] =
    precomputedSolids ?? placed.map((p) => p.solid);
  const partBoxes: Float64Array =
    precomputedBoxes ?? computePartWorldBoxes(placed, solids);
  const partQueues: Map<ILoftComposition.IPart, IPartOwnerQueue> = new Map();
  for (let i: number = 0; i < partCount; ++i) {
    const part: ILoftComposition.IPart = placed[i]!;
    let queue: IPartOwnerQueue | undefined = partQueues.get(part);
    if (queue === undefined) {
      queue = { indices: [], cursor: 0 };
      partQueues.set(part, queue);
    }
    queue.indices.push(i);
  }
  const partPositive: Uint8Array = new Uint8Array(partCount);
  const boundedRoot: IBoundedNode | null = buildBoundedNode(
    rooted,
    partQueues,
    partBoxes,
    partPositive,
    true,
  );
  if (boundedRoot === null) return runs;

  const stack: Int32Array = new Int32Array(256);

  for (let owner: number = 0; owner < partCount; ++owner) {
    if (partPositive[owner] === 0) continue;
    const part: ILoftComposition.IPart = placed[owner]!;
    if (part.root === null) continue;
    const solid: ILoftSolid = solids[owner]!;
    const { frame, holds, folds } = part;
    const { positions, normals, triangles, nodes, bounds, detail, rise, period } = solid;
    const mirrorMargin: number = 4 * detail + 2 * unit + rise;
    if (symmetric && partBoxes[6 * owner + 3]! <= mirrorMargin) continue;
    const charts: Float64Array = chartsOf ? chartsOf(owner) : solid.charts;
    const open: boolean = period === 0;
    const sampleCount: number = positions.length / 3;
    if (sampleCount < 16) continue;
    const first: number = open ? 1 : 0;
    const last: number = sampleCount - 1;
    let wide: number = 1;
    while (
      first + wide < sampleCount &&
      charts[2 * (first + wide)] === charts[2 * first]
    ) {
      ++wide;
    }
    if (wide < 4) continue;
    const bodySamples: number = open ? last - 1 : last + 1;
    if (bodySamples % wide !== 0) continue;
    const rings: number = bodySamples / wide;
    if (rings < 2 * OVERLAP_RINGS + MIN_CORE_RINGS + 1) continue;

    // Verify grid layout: every ring has constant station, strictly increasing station across rings,
    // and strictly increasing turn across columns without corner/pole duplicates.
    const ringStations: Float64Array = new Float64Array(rings);
    let regularColumns: boolean = true;
    for (let c: number = 0; c < wide; ++c) {
      const t0: number = charts[2 * (first + c) + 1]!;
      const t1: number = charts[2 * (first + ((c + 1) % wide)) + 1]!;
      if (c + 1 < wide ? !(t1 > t0) : !(t0 < 1)) {
        regularColumns = false;
        break;
      }
    }
    if (!regularColumns) continue;

    const ringValid: Uint8Array = new Uint8Array(rings);
    const ringWorldBoxes: Float64Array = new Float64Array(6 * rings);
    const ringLocalCenters: Float64Array = new Float64Array(3 * rings);
    const ringPerimeters: Float64Array = new Float64Array(rings);
    // Matches `contourLoftComposition`'s `2 * side` query limit for cells up to `side <= 2 * detail`.
    const queryLimit: number = 4 * detail + rise;

    for (let r: number = 0; r < rings; ++r) {
      const base: number = first + r * wide;
      const st: number = charts[2 * base]!;
      ringStations[r] = st;
      let ok: boolean = st > -Infinity && st < Infinity;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      let sumLx: number = 0;
      let sumLy: number = 0;
      let sumLz: number = 0;
      let ringPerimeter: number = 0;

      for (let c: number = 0; ok && c < wide; ++c) {
        const v: number = base + c;
        if (charts[2 * v] !== st) {
          ok = false;
          break;
        }
        if (holds !== undefined && holds[v] !== 1) {
          ok = false;
          break;
        }
        if (folds !== undefined && folds[v] !== 0) {
          ok = false;
          break;
        }
        const nextV: number = base + ((c + 1) % wide);
        const o: number = 3 * v;
        const on: number = 3 * nextV;
        const colStep: number = hypotBinary64(
          positions[on]! - positions[o]!,
          positions[on + 1]! - positions[o + 1]!,
          positions[on + 2]! - positions[o + 2]!,
        );
        if (!(colStep > 0)) {
          ok = false;
          break;
        }
        ringPerimeter += colStep;
        sumLx += positions[o]!;
        sumLy += positions[o + 1]!;
        sumLz += positions[o + 2]!;
        const [wx, wy, wz] = leaveLoftFrame(
          frame,
          positions[o]!,
          positions[o + 1]!,
          positions[o + 2]!,
        );
        if (symmetric && wx <= mirrorMargin) {
          ok = false;
          break;
        }
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wz < minZ) minZ = wz;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
        if (wz > maxZ) maxZ = wz;
      }
      if (ok && r > 0 && !(st > ringStations[r - 1]!)) ok = false;
      ringValid[r] = ok ? 1 : 0;
      ringPerimeters[r] = ringPerimeter;
      ringLocalCenters[3 * r] = sumLx / wide;
      ringLocalCenters[3 * r + 1] = sumLy / wide;
      ringLocalCenters[3 * r + 2] = sumLz / wide;
      const b: number = 6 * r;
      ringWorldBoxes[b] = minX;
      ringWorldBoxes[b + 1] = minY;
      ringWorldBoxes[b + 2] = minZ;
      ringWorldBoxes[b + 3] = maxX;
      ringWorldBoxes[b + 4] = maxY;
      ringWorldBoxes[b + 5] = maxZ;
    }

    // Pre-filter contiguous valid-ring runs before invoking `pruneLoftComposition`
    // so short parts or mirror-crossing parts perform zero extra BVH/winding reads.
    const minBandRun: number = 2 * OVERLAP_RINGS + MIN_CORE_RINGS;
    const bandEligible: Uint8Array = new Uint8Array(rings - 1);
    let eligibleBands: number = 0;
    {
      let r: number = 0;
      while (r < rings) {
        if (ringValid[r] === 0) {
          ++r;
          continue;
        }
        const runStart: number = r;
        while (r < rings && ringValid[r] === 1) ++r;
        const runEnd: number = r - 1;
        if (runEnd - runStart >= minBandRun) {
          const box = unionRingBoxes(ringWorldBoxes, runStart, runEnd);
          const extent: number = hypotBinary64(
            box[3] - box[0],
            box[4] - box[1],
            box[5] - box[2],
          );
          if (extent >= 4 * detail) {
            for (let b: number = runStart; b < runEnd; ++b) {
              bandEligible[b] = 1;
              ++eligibleBands;
            }
          }
        }
      }
    }
    if (eligibleBands === 0) continue;

    // Certify each eligible adjacent ring band `[r, r + 1]` from the composition root AND against same-solid sheets.
    const bandCount: number = rings - 1;
    const bandClear: Uint8Array = new Uint8Array(bandCount);
    const selfReachPad: number = 2 * detail + 2 * rise;

    for (let r: number = 0; r < bandCount; ++r) {
      if (bandEligible[r] === 0) continue;
      // Check axial edge non-degeneracy and bounded dihedral turn across the band.
      const base0: number = first + r * wide;
      const base1: number = first + (r + 1) * wide;
      let bandGeomOk: boolean = true;
      for (let c: number = 0; c < wide; ++c) {
        const v0: number = base0 + c;
        const v1: number = base1 + c;
        const o0: number = 3 * v0;
        const o1: number = 3 * v1;
        if (
          positions[o0] === positions[o1] &&
          positions[o0 + 1] === positions[o1 + 1] &&
          positions[o0 + 2] === positions[o1 + 2]
        ) {
          bandGeomOk = false;
          break;
        }
        const dot: number =
          normals[o0]! * normals[o1]! +
          normals[o0 + 1]! * normals[o1 + 1]! +
          normals[o0 + 2]! * normals[o1 + 2]!;
        if (!(dot >= CLEAR_MAX_TURN)) {
          bandGeomOk = false;
          break;
        }
      }
      if (!bandGeomOk) continue;

      const b0: number = 6 * r;
      const b1: number = 6 * (r + 1);
      const minX: number = Math.min(ringWorldBoxes[b0]!, ringWorldBoxes[b1]!);
      const minY: number = Math.min(ringWorldBoxes[b0 + 1]!, ringWorldBoxes[b1 + 1]!);
      const minZ: number = Math.min(ringWorldBoxes[b0 + 2]!, ringWorldBoxes[b1 + 2]!);
      const maxX: number = Math.max(ringWorldBoxes[b0 + 3]!, ringWorldBoxes[b1 + 3]!);
      const maxY: number = Math.max(ringWorldBoxes[b0 + 4]!, ringWorldBoxes[b1 + 4]!);
      const maxZ: number = Math.max(ringWorldBoxes[b0 + 5]!, ringWorldBoxes[b1 + 5]!);
      const cx: number = 0.5 * (minX + maxX);
      const cy: number = 0.5 * (minY + maxY);
      const cz: number = 0.5 * (minZ + maxZ);
      const spread: number =
        0.5 * hypotBinary64(maxX - minX, maxY - minY, maxZ - minZ) + rise;

      if (
        hasOtherPartInReach(
          boundedRoot,
          owner,
          cx,
          cy,
          cz,
          spread,
          queryLimit,
        )
      ) {
        continue;
      }

      // Same-solid self-clearance: every triangle of `solid` overlapping the band's
      // local swept neighborhood must belong to one monotonically-receding contiguous
      // ring sleeve around `[r, r + 1]` (rejecting U-turns, returning folds and tips).
      const [lx, ly, lz] = enterLoftFrame(frame, cx, cy, cz);
      const localReach: number = spread + selfReachPad;
      const localReach2: number = localReach * localReach;
      let minHitRing: number = r;
      let maxHitRing: number = r + 1;
      let selfClear: boolean = true;
      let sp: number = 1;
      stack[0] = 0;
      while (sp > 0 && selfClear) {
        const node: number = stack[--sp]!;
        if (loftBoxDistance(bounds, node, lx, ly, lz) > localReach2) continue;
        const nFirst: number = nodes[2 * node]!;
        const nSecond: number = nodes[2 * node + 1]!;
        if (nSecond > 0) {
          stack[sp++] = nSecond;
          stack[sp++] = nFirst;
          continue;
        }
        const end: number = nFirst - nSecond;
        for (let t: number = nFirst; t < end; ++t) {
          for (let corner: number = 0; corner < 3; ++corner) {
            const vid: number = triangles[3 * t + corner]!;
            if (open && (vid === 0 || vid === last)) {
              selfClear = false;
              break;
            }
            const vr: number = Math.floor((vid - first) / wide);
            if (vr < minHitRing) minHitRing = vr;
            if (vr > maxHitRing) maxHitRing = vr;
          }
          if (!selfClear) break;
        }
      }
      if (selfClear) {
        const ringDistSq = (idx: number): number => {
          const dx: number = ringLocalCenters[3 * idx]! - lx;
          const dy: number = ringLocalCenters[3 * idx + 1]! - ly;
          const dz: number = ringLocalCenters[3 * idx + 2]! - lz;
          return dx * dx + dy * dy + dz * dz;
        };
        let prevD: number = ringDistSq(r);
        for (let k: number = r - 1; k >= minHitRing; --k) {
          const d: number = ringDistSq(k);
          if (!(d > prevD)) {
            selfClear = false;
            break;
          }
          prevD = d;
        }
        prevD = ringDistSq(r + 1);
        for (let k: number = r + 2; selfClear && k <= maxHitRing; ++k) {
          const d: number = ringDistSq(k);
          if (!(d > prevD)) {
            selfClear = false;
            break;
          }
          prevD = d;
        }
      }
      if (selfClear) bandClear[r] = 1;
    }

    // Collect maximal contiguous clear runs `[rStart .. rEnd]`.
    const reflected: boolean = frame !== null && isReflectedAxes(frame.axes);
    let bandIdx: number = 0;
    while (bandIdx < bandCount) {
      if (bandClear[bandIdx] === 0) {
        ++bandIdx;
        continue;
      }
      const rStart: number = bandIdx;
      while (bandIdx < bandCount && bandClear[bandIdx] === 1) ++bandIdx;
      const rEnd: number = bandIdx;
      // Reserve at least OVERLAP_RINGS rings AND >= 3 * detail axial clearance on each end
      // so sacrificial DC stars stay intact regardless of ring density.
      const minOverlapDist: number = 3 * detail;
      let rCoreStart: number = rStart + OVERLAP_RINGS;
      while (
        rCoreStart < rEnd &&
        centerDistance(ringLocalCenters, rStart, rCoreStart) < minOverlapDist
      ) {
        ++rCoreStart;
      }
      let rCoreEnd: number = rEnd - OVERLAP_RINGS;
      while (
        rCoreEnd > rCoreStart &&
        centerDistance(ringLocalCenters, rCoreEnd, rEnd) < minOverlapDist
      ) {
        --rCoreEnd;
      }
      if (rCoreEnd - rCoreStart + 1 < MIN_CORE_RINGS) continue;

      // Bound splice benefit locally against prospective coarsened octree dual-contouring
      // density and reject dense or nonuniformly compressed raw loft grids:
      // 1. Every individual core band must stay non-compressed circumferentially and axially.
      // 2. Total materialized core vertices must not significantly exceed the prospective
      //    coarsened DC vertex budget estimated from `min(4 * detail, 2 * R * sin(15 deg))`.
      let coreArea: number = 0;
      let estimatedDcCoreVerts: number = 0;
      let coreDensityOk: boolean = true;
      const minColPerim: number = 0.5 * wide * detail;
      const minBandStep: number = 0.5 * detail;
      const minBandArea: number = 0.65 * wide * detail * detail;
      for (let r: number = rCoreStart; r < rCoreEnd; ++r) {
        const p0: number = ringPerimeters[r]!;
        const p1: number = ringPerimeters[r + 1]!;
        const bandStep: number = centerDistance(ringLocalCenters, r, r + 1);
        const meanPerim: number = 0.5 * (p0 + p1);
        const bandArea: number = meanPerim * bandStep;
        if (
          !(p0 >= minColPerim) ||
          !(p1 >= minColPerim) ||
          !(bandStep >= minBandStep) ||
          !(bandArea >= minBandArea)
        ) {
          coreDensityOk = false;
          break;
        }
        coreArea += bandArea;
        const ringRadius: number = meanPerim / (2 * Math.PI);
        // Match octree DC's power-of-two cell coarsening (`detail`, `2 * detail`, `4 * detail`)
        // capped by circumferential curvature (`TURN.bent`: `2 * R * sin(15 deg) ≈ 0.52 * R`),
        // with the `4 / pi` axis-aligned dual-cell factor on a circular cross-section.
        const maxCurvSide: number = 0.52 * ringRadius;
        const dcSide: number =
          maxCurvSide >= 4 * detail
            ? 4 * detail
            : maxCurvSide >= 2 * detail
              ? 2 * detail
              : detail;
        estimatedDcCoreVerts += (4 / Math.PI) * (bandArea / (dcSide * dcSide));
      }
      const coreQuads: number = (rCoreEnd - rCoreStart) * wide;
      const coreVerts: number = (rCoreEnd - rCoreStart + 1) * wide;
      if (
        !coreDensityOk ||
        !(coreArea >= 0.75 * coreQuads * detail * detail) ||
        !(coreVerts <= 1.35 * estimatedDcCoreVerts)
      ) {
        continue;
      }

      // Require minimum axial length across the core (>= 4 * detail) so short runs stay on DC.
      const coreBox = unionRingBoxes(ringWorldBoxes, rCoreStart, rCoreEnd);
      const coreExtent: number = hypotBinary64(
        coreBox[3] - coreBox[0],
        coreBox[4] - coreBox[1],
        coreBox[5] - coreBox[2],
      );
      if (!(coreExtent >= 4 * detail)) continue;
      const clearBox = unionRingBoxes(ringWorldBoxes, rStart, rEnd);

      // Verify outward quad orientation on the core's first quad.
      const q0: number = first + rCoreStart * wide;
      const q1: number = q0 + 1;
      const q2: number = first + (rCoreStart + 1) * wide + 1;
      const facing: number = triFacing(positions, normals, q0, q1, q2);
      if (facing === 0) continue;
      const inward: boolean = facing < 0;
      const reverseWinding: boolean = inward !== reflected;

      const skipMinRing: number = rCoreStart + 1;
      const skipMaxRing: number = rCoreEnd - 1;
      const canSkipCell = (
        cx: number,
        cy: number,
        cz: number,
        cellSide: number,
        _gridUnit: number,
      ): boolean => {
        // Test the cell's own possible zero-set neighborhood (half-diagonal + half-cell pad + rise).
        const reach: number =
          ((Math.sqrt(3) / 2 + 0.5) * cellSide + rise) * (1 + 1e-9);
        // Fast world-AABB reject before touching BVH.
        if (
          cx + reach < coreBox[0] ||
          cx - reach > coreBox[3] ||
          cy + reach < coreBox[1] ||
          cy - reach > coreBox[4] ||
          cz + reach < coreBox[2] ||
          cz - reach > coreBox[5]
        ) {
          return false;
        }
        const [lx, ly, lz] = enterLoftFrame(frame, cx, cy, cz);
        const reach2: number = reach * reach;
        const localStack: Int32Array = new Int32Array(128);
        let top: number = 1;
        localStack[0] = 0;
        let sawCoreTri: boolean = false;
        while (top > 0) {
          const node: number = localStack[--top]!;
          if (loftBoxDistance(bounds, node, lx, ly, lz) > reach2) continue;
          const nFirst: number = nodes[2 * node]!;
          const nSecond: number = nodes[2 * node + 1]!;
          if (nSecond > 0) {
            localStack[top++] = nSecond;
            localStack[top++] = nFirst;
            continue;
          }
          const end: number = nFirst - nSecond;
          for (let t: number = nFirst; t < end; ++t) {
            for (let corner: number = 0; corner < 3; ++corner) {
              const vid: number = triangles[3 * t + corner]!;
              if (open && (vid === 0 || vid === last)) return false;
              const vr: number = Math.floor((vid - first) / wide);
              if (vr < skipMinRing || vr > skipMaxRing) return false;
            }
            sawCoreTri = true;
          }
        }
        return sawCoreTri;
      };

      runs.push({
        owner,
        part,
        open,
        wide,
        rings,
        first,
        rStart,
        rEnd,
        rCoreStart,
        rCoreEnd,
        coreStationMin: ringStations[rCoreStart]!,
        coreStationMax: ringStations[rCoreEnd]!,
        lowerCutStation: 0.5 * (ringStations[rStart + 1]! + ringStations[rCoreStart]!),
        upperCutStation: 0.5 * (ringStations[rCoreEnd]! + ringStations[rEnd - 1]!),
        coreBox,
        clearBox,
        reverseWinding,
        canSkipCell,
      });
    }
  }
  return runs;
}

function centerDistance(
  centers: Float64Array,
  a: number,
  b: number,
): number {
  return hypotBinary64(
    centers[3 * b]! - centers[3 * a]!,
    centers[3 * b + 1]! - centers[3 * a + 1]!,
    centers[3 * b + 2]! - centers[3 * a + 2]!,
  );
}

function unionRingBoxes(
  boxes: Float64Array,
  from: number,
  to: number,
): readonly [number, number, number, number, number, number] {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let r: number = from; r <= to; ++r) {
    const b: number = 6 * r;
    if (boxes[b]! < minX) minX = boxes[b]!;
    if (boxes[b + 1]! < minY) minY = boxes[b + 1]!;
    if (boxes[b + 2]! < minZ) minZ = boxes[b + 2]!;
    if (boxes[b + 3]! > maxX) maxX = boxes[b + 3]!;
    if (boxes[b + 4]! > maxY) maxY = boxes[b + 4]!;
    if (boxes[b + 5]! > maxZ) maxZ = boxes[b + 5]!;
  }
  return [minX, minY, minZ, maxX, maxY, maxZ];
}

function triFacing(
  positions: Float64Array,
  normals: Float64Array,
  a: number,
  b: number,
  c: number,
): number {
  const oa: number = 3 * a;
  const ob: number = 3 * b;
  const oc: number = 3 * c;
  const ux: number = positions[ob]! - positions[oa]!;
  const uy: number = positions[ob + 1]! - positions[oa + 1]!;
  const uz: number = positions[ob + 2]! - positions[oa + 2]!;
  const vx: number = positions[oc]! - positions[oa]!;
  const vy: number = positions[oc + 1]! - positions[oa + 1]!;
  const vz: number = positions[oc + 2]! - positions[oa + 2]!;
  const cx: number = uy * vz - uz * vy;
  const cy: number = uz * vx - ux * vz;
  const cz: number = ux * vy - uy * vx;
  return (
    cx * (normals[oa]! + normals[ob]! + normals[oc]!) +
    cy * (normals[oa + 1]! + normals[ob + 1]! + normals[oc + 1]!) +
    cz * (normals[oa + 2]! + normals[ob + 2]! + normals[oc + 2]!)
  );
}

interface IPartOwnerQueue {
  readonly indices: number[];
  cursor: number;
}

interface IBoundedNode {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly owner: number;
  readonly ownerSet: ReadonlySet<number>;
  readonly part: ILoftComposition.IPart | null;
  readonly radius: number;
  readonly room: number;
  readonly maxRadiusSum: number;
  readonly maxRoom: number;
  readonly left: IBoundedNode | null;
  readonly right: IBoundedNode | null;
  readonly blendChildren: readonly IBoundedNode[] | null;
}

function computePartWorldBoxes(
  placed: readonly ILoftComposition.IPart[],
  solids: readonly ILoftSolid[],
): Float64Array {
  const boxes: Float64Array = new Float64Array(6 * placed.length);
  for (let i: number = 0; i < placed.length; ++i) {
    const part: ILoftComposition.IPart = placed[i]!;
    const { bounds: b, rise } = solids[i]!;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let k: number = 0; k < 8; ++k) {
      const [wx, wy, wz] = leaveLoftFrame(
        part.frame,
        b[k & 1 ? 3 : 0]!,
        b[k & 2 ? 4 : 1]!,
        b[k & 4 ? 5 : 2]!,
      );
      if (wx - rise < minX) minX = wx - rise;
      if (wy - rise < minY) minY = wy - rise;
      if (wz - rise < minZ) minZ = wz - rise;
      if (wx + rise > maxX) maxX = wx + rise;
      if (wy + rise > maxY) maxY = wy + rise;
      if (wz + rise > maxZ) maxZ = wz + rise;
    }
    const o: number = 6 * i;
    boxes[o] = minX;
    boxes[o + 1] = minY;
    boxes[o + 2] = minZ;
    boxes[o + 3] = maxX;
    boxes[o + 4] = maxY;
    boxes[o + 5] = maxZ;
  }
  return boxes;
}

function buildBoundedNode(
  node: ILoftComposition,
  partQueues: ReadonlyMap<ILoftComposition.IPart, IPartOwnerQueue>,
  partBoxes: Float64Array,
  partPositive: Uint8Array,
  positive: boolean,
): IBoundedNode | null {
  if (node.type === "part") {
    const queue: IPartOwnerQueue | undefined = partQueues.get(node);
    if (queue === undefined || queue.cursor >= queue.indices.length) return null;
    const owner: number = queue.indices[queue.cursor++]!;
    if (positive) partPositive[owner] = 1;
    const o: number = 6 * owner;
    return {
      minX: partBoxes[o]!,
      minY: partBoxes[o + 1]!,
      minZ: partBoxes[o + 2]!,
      maxX: partBoxes[o + 3]!,
      maxY: partBoxes[o + 4]!,
      maxZ: partBoxes[o + 5]!,
      owner,
      ownerSet: new Set([owner]),
      part: node,
      radius: 0,
      room: 0,
      maxRadiusSum: 0,
      maxRoom: 0,
      left: null,
      right: null,
      blendChildren: null,
    };
  }
  const built: IBoundedNode[] = [];
  for (let i: number = 0; i < node.children.length; ++i) {
    const childPositive: boolean =
      positive && (node.type === "union" || i === 0);
    const child: ILoftComposition = node.children[i]!;
    const childNode: IBoundedNode | null = buildBoundedNode(
      child,
      partQueues,
      partBoxes,
      partPositive,
      childPositive,
    );
    if (childNode !== null) built.push(childNode);
  }
  if (built.length === 0) return null;
  const ownerSet: Set<number> = new Set();
  for (let i: number = 0; i < built.length; ++i) {
    for (const id of built[i]!.ownerSet) ownerSet.add(id);
  }
  const childTree: IBoundedNode = buildBoundedTree([...built], 0, built.length);
  const room: number = measureLoftRoom(node);
  const radius: number = node.radius;
  return {
    minX: childTree.minX,
    minY: childTree.minY,
    minZ: childTree.minZ,
    maxX: childTree.maxX,
    maxY: childTree.maxY,
    maxZ: childTree.maxZ,
    owner: -1,
    ownerSet,
    part: null,
    radius,
    room,
    maxRadiusSum: radius + childTree.maxRadiusSum,
    maxRoom: Math.max(room + childTree.maxRadiusSum, childTree.maxRoom),
    left: childTree,
    right: null,
    blendChildren: built,
  };
}

function buildBoundedTree(
  items: IBoundedNode[],
  start: number,
  end: number,
): IBoundedNode {
  if (end - start === 1) return items[start]!;
  let cMinX: number = Infinity;
  let cMinY: number = Infinity;
  let cMinZ: number = Infinity;
  let cMaxX: number = -Infinity;
  let cMaxY: number = -Infinity;
  let cMaxZ: number = -Infinity;
  for (let i: number = start; i < end; ++i) {
    const item: IBoundedNode = items[i]!;
    const cx: number = 0.5 * (item.minX + item.maxX);
    const cy: number = 0.5 * (item.minY + item.maxY);
    const cz: number = 0.5 * (item.minZ + item.maxZ);
    if (cx < cMinX) cMinX = cx;
    if (cy < cMinY) cMinY = cy;
    if (cz < cMinZ) cMinZ = cz;
    if (cx > cMaxX) cMaxX = cx;
    if (cy > cMaxY) cMaxY = cy;
    if (cz > cMaxZ) cMaxZ = cz;
  }
  const ex: number = cMaxX - cMinX;
  const ey: number = cMaxY - cMinY;
  const ez: number = cMaxZ - cMinZ;
  const axis: 0 | 1 | 2 = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
  const slice: IBoundedNode[] = items.slice(start, end);
  slice.sort((a, b) =>
    axis === 0
      ? a.minX + a.maxX - (b.minX + b.maxX)
      : axis === 1
        ? a.minY + a.maxY - (b.minY + b.maxY)
        : a.minZ + a.maxZ - (b.minZ + b.maxZ),
  );
  for (let i: number = 0; i < slice.length; ++i) items[start + i] = slice[i]!;
  const mid: number = (start + end) >> 1;
  const left: IBoundedNode = buildBoundedTree(items, start, mid);
  const right: IBoundedNode = buildBoundedTree(items, mid, end);
  const ownerSet: Set<number> = new Set();
  for (const id of left.ownerSet) ownerSet.add(id);
  for (const id of right.ownerSet) ownerSet.add(id);
  return {
    minX: Math.min(left.minX, right.minX),
    minY: Math.min(left.minY, right.minY),
    minZ: Math.min(left.minZ, right.minZ),
    maxX: Math.max(left.maxX, right.maxX),
    maxY: Math.max(left.maxY, right.maxY),
    maxZ: Math.max(left.maxZ, right.maxZ),
    owner: -1,
    ownerSet,
    part: null,
    radius: 0,
    room: 0,
    maxRadiusSum: Math.max(left.maxRadiusSum, right.maxRadiusSum),
    maxRoom: Math.max(left.maxRoom, right.maxRoom),
    left,
    right,
    blendChildren: null,
  };
}

function hasOtherPartInReach(
  node: IBoundedNode,
  owner: number,
  cx: number,
  cy: number,
  cz: number,
  spread: number,
  limit: number,
): boolean {
  // Along the path to `owner`, once every sibling branch of a blend is proven outside
  // `max(limit + node.radius, node.room)`, the blend reduces identically to `owner`'s
  // own branch without compounding unrelated ancestor radii into deeper joins.
  if (node.blendChildren !== null && node.ownerSet.has(owner)) {
    const siblingLimit: number =
      node.radius > 0 || node.room > 0
        ? Math.max(limit + node.radius, node.room)
        : limit;
    for (let i: number = 0; i < node.blendChildren.length; ++i) {
      const child: IBoundedNode = node.blendChildren[i]!;
      const childLimit: number = child.ownerSet.has(owner) ? limit : siblingLimit;
      if (hasOtherPartInReach(child, owner, cx, cy, cz, spread, childLimit)) {
        return true;
      }
    }
    return false;
  }
  const pad: number =
    spread + Math.max(limit + node.maxRadiusSum, node.maxRoom);
  if (
    cx + pad < node.minX ||
    cx - pad > node.maxX ||
    cy + pad < node.minY ||
    cy - pad > node.maxY ||
    cz + pad < node.minZ ||
    cz - pad > node.maxZ
  ) {
    return false;
  }
  if (node.owner >= 0) {
    if (node.owner === owner) return false;
    return pruneLoftComposition(node.part!, cx, cy, cz, spread, limit) !== null;
  }
  const childLimit: number =
    node.radius > 0 || node.room > 0
      ? Math.max(limit + node.radius, node.room)
      : limit;
  if (
    node.left !== null &&
    hasOtherPartInReach(node.left, owner, cx, cy, cz, spread, childLimit)
  ) {
    return true;
  }
  if (
    node.right !== null &&
    hasOtherPartInReach(node.right, owner, cx, cy, cz, spread, childLimit)
  ) {
    return true;
  }
  return false;
}

function isReflectedAxes(
  [p, q, r]: readonly (readonly [number, number, number])[],
): boolean {
  return (
    p![0] * (q![1] * r![2] - q![2] * r![1]) -
      p![1] * (q![0] * r![2] - q![2] * r![0]) +
      p![2] * (q![0] * r![1] - q![1] * r![0]) <
    0
  );
}
