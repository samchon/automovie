import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryHarmonicFieldOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { measureHumanLidTurn } from "./measureHumanLidTurn";
import { turnHumanLidRay } from "./turnHumanLidRay";

/**
 * Extend lid and outer-face motions across the orbital skin patch.
 *
 * Uses the cotangent Dirichlet solve of PMP in globe coordinates
 * (turn about its middle, distance to it) combined with a precomputed scalar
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
 * The skin is a plate some millimetres before the globe. It carries its own distance to the
 * middle of the eye along and does not follow the globe under it: a clearance measured over
 * the cornea would leave the step at the edge of the cornea in a lid that has closed.
 *
 * Precomputes flat inner/outer boundary edge tables, Hermite weights and
 * reusable RHS scratch buffers once per eye so all 36+ lid/gaze keys avoid
 * repeated `Map`/`Set` lookups and per-key `Float64Array` allocations while
 * preserving exact floating-point accumulation order.
 *
 * @param side Eye at rest.
 * @param positions Whole skin in metres.
 * @param points Shelf and lining in eye coordinates.
 * @param face Free vertices at rest in eye coordinates.
 * @param field Cotangent system for the free facial patch.
 * @returns Coupled projection and outer-channel harmonic extension.
 */
export function prepareHumanLidExterior(
  side: IHumanLidRig.ISide,
  positions: ArrayLike<number>,
  points: ReadonlyMap<number, IHumanLidPoint>,
  face: ReadonlyMap<number, IHumanLidPoint>,
  field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField,
  margin?: ReadonlySet<number>,
): {
  project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
    marginOnly?: boolean,
  ): void;
  extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple>;
} {
  // Compact inner and outer boundary vertices and pre-split boundary edges
  // once in the order of `field.boundary`.
  const innerVertsList: number[] = [];
  const innerRest: AutoMovieVector3Tuple[] = [];
  const innerSlotOf: Map<number, number> = new Map();

  const outerVertsList: number[] = [];
  const outerRest: AutoMovieVector3Tuple[] = [];
  const outerSlotOf: Map<number, number> = new Map();

  const inEdgeRowList: number[] = [];
  const inEdgeSlotList: number[] = [];
  const inEdgeWeightList: number[] = [];
  const outEdgeRowList: number[] = [];
  const outEdgeSlotList: number[] = [];
  const outEdgeWeightList: number[] = [];

  const nUnknowns: number = field.vertices.length;
  const coordRhs: Float64Array = new Float64Array(nUnknowns);

  field.boundary.row.forEach((row: number, e: number): void => {
    const v: number = field.boundary.vertex[e]!;
    const w: number = field.boundary.weight[e]!;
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
      innerRest.push(anchor.rest);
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
    outerRest.push([px, py, pz]);
    outEdgeRowList.push(row);
    outEdgeSlotList.push(slot);
    outEdgeWeightList.push(w);
  });

  // Motion changes the new length, but each border keeps its own
  // original distance from the globe throughout this prepared field.
  const lengthOf = ([x, y, z]: AutoMovieVector3Tuple): number =>
    AutoMovieGeometryMath.hypot(x, y, z);
  const innerSize: Float64Array = Float64Array.from(innerRest, lengthOf);
  const outerSize: Float64Array = Float64Array.from(outerRest, lengthOf);
  const innerCount: number = innerVertsList.length;
  const innerVerts: Int32Array = Int32Array.from(innerVertsList);

  const outerCount: number = outerVertsList.length;
  const outerVerts: Int32Array = Int32Array.from(outerVertsList);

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
  const harmonicCoord: Float64Array = field.solve(coordRhs, 1);
  const faceCount: number = face.size;
  const faceVerts: Int32Array = new Int32Array(faceCount);
  const marginRows: number[] = [];
  const faceUnknown: Int32Array = new Int32Array(faceCount);
  const faceRest: AutoMovieVector3Tuple[] = [];
  const faceSize: Float64Array = new Float64Array(faceCount);
  const faceInW: Float64Array = new Float64Array(faceCount);
  const faceOutW: Float64Array = new Float64Array(faceCount);
  const { hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  let fIdx: number = 0;
  for (const [v, { rest }] of face) {
    const unk: number = field.row[v]!;
    const s: number = Math.max(0, Math.min(1, harmonicCoord[unk]!));
    if (margin?.has(v)) marginRows.push(fIdx);
    faceVerts[fIdx] = v;
    faceUnknown[fIdx] = unk;
    faceRest.push(rest);
    faceSize[fIdx] = hypot(rest[0], rest[1], rest[2]);
    faceInW[fIdx] = s * (3 - 2 * s);
    faceOutW[fIdx] = (1 - s) * (1 + 2 * s);
    ++fIdx;
  }

  // Reusable per-call scratch buffers, scoped to this eye's prepared surface.
  const innerDelta: Float64Array = new Float64Array(4 * innerCount);
  const outerPresent: Uint8Array = new Uint8Array(outerCount);
  const outerDelta: Float64Array = new Float64Array(4 * outerCount);
  // The three parts of the turn and the distance of each row in turn.
  const load: Float64Array = new Float64Array(4 * nUnknowns);
  // One edge often stays where it was from one key to the next, and at rest both ask for the same.
  const last: Record<"inner" | "outer", IAnswer | null> = {
    inner: null,
    outer: null,
  };

  /** Turn and distance that a vertex gained since rest. */
  function writeDelta(
    slot: number,
    place: AutoMovieVector3Tuple,
    rest: AutoMovieVector3Tuple,
    size: number,
    out: Float64Array,
  ): void {
    out.set(measureHumanLidTurn(rest, place), 4 * slot);
    out[4 * slot + 3] =
      hypot(place[0], place[1], place[2]) - size;
  }

  /** Unit direction of a face vertex under a turn. */
  function turned(
    idx: number,
    x: number,
    y: number,
    z: number,
  ): AutoMovieVector3Tuple {
    const ray: AutoMovieVector3Tuple = turnHumanLidRay(faceRest[idx]!, x, y, z);
    const size: number = hypot(ray[0], ray[1], ray[2]);
    return [ray[0] / size, ray[1] / size, ray[2] / size];
  }

  function solveInner(): Float64Array {
    load.fill(0);
    for (let e: number = 0; e < inEdgeCount; ++e) {
      const row: number = inEdgeRow[e]!;
      const slot: number = inEdgeSlot[e]!;
      const w: number = inEdgeWeight[e]!;
      for (let k: number = 0; k < 4; ++k)
        load[4 * row +
        k]! += w * innerDelta[4 * slot +
        k]!;
    }
    return answerOf("inner");
  }

  /** Answer to the load, solved only if neither edge asked for the same one last. */
  function answerOf(edge: "inner" | "outer"): Float64Array {
    const same = (one: IAnswer | null): boolean => one !== null &&
      one.load.every((
      sum,
      k,
    ) => Object.is(sum, load[k]));
    const found: IAnswer | null = same(last.inner)
      ? last.inner
      : same(last.outer)
        ? last.outer
        : null;
    // The field may give each answer in the same buffer.
    const answer: IAnswer = found ??
      { load: load.slice(), motion: field.solve(load, 4).slice() };
    last[edge] = answer;
    return answer.motion;
  }

  function solveOuter(): Float64Array {
    load.fill(0);
    for (let e: number = 0; e < outEdgeCount; ++e) {
      const slot: number = outEdgeSlot[e]!;
      if (outerPresent[slot] === 0) continue;
      const row: number = outEdgeRow[e]!;
      const w: number = outEdgeWeight[e]!;
      for (let k: number = 0; k < 4; ++k)
        load[4 * row +
        k]! += w * outerDelta[4 * slot +
        k]!;
    }
    return answerOf("outer");
  }

  function project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
    marginOnly?: boolean,
  ): void {
    if (marginOnly && marginRows.length === 0) return;
    for (let s: number = 0; s < innerCount; ++s) {
      const v: number = innerVerts[s]!;
      const start: AutoMovieVector3Tuple = samples.get(v)!.point;
      const shift: AutoMovieVector3Tuple | undefined = carried.get(v)?.position;
      writeDelta(
        s,
        [
          start[0] + (shift?.[0] ?? 0),
          start[1] + (shift?.[1] ?? 0),
          start[2] + (shift?.[2] ?? 0),
        ],
        innerRest[s]!,
        innerSize[s]!,
        innerDelta,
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
      const [sx, sy, sz]: AutoMovieVector3Tuple = (sample?.point ??
        outerRest[s])!;
      writeDelta(
        s,
        [sx + (shift?.[0] ?? 0), sy + (shift?.[1] ?? 0), sz + (shift?.[2] ?? 0)],
        outerRest[s]!,
        outerSize[s]!,
        outerDelta,
      );
    }
    const near: Float64Array = solveInner();
    const far: Float64Array | null = hasOuter ? solveOuter() : null;
    // The closed pose needs the same harmonic field, but only the margin
    // samples read it. The actual pose still projects every exterior row.
    const outerRadius = radius.bound?.maxRadius ?? Infinity;
    const count: number = marginOnly ? marginRows.length : faceCount;
    for (let row: number = 0; row < count; ++row) {
      const idx: number = marginOnly ? marginRows[row]! : row;
      const v: number = faceVerts[idx]!;
      const i: number = 4 * faceUnknown[idx]!;
      const inW: number = faceInW[idx]!;
      const outW: number = faceOutW[idx]!;
      const both = (k: number): number => near[i +
        k]! * inW +
        (far ? far[i + k]! * outW : 0);
      const [dx, dy, dz]: AutoMovieVector3Tuple = turned(
        idx,
        both(0),
        both(1),
        both(2),
      );
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      // A thin edge that comes to lie before the cornea still stays out of it.
      const carriedDistance = faceSize[idx]! + both(3);
      const distance = carriedDistance > outerRadius
        ? carriedDistance
        : Math.max(radius(dx, dy, dz), carriedDistance);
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
      const [x, y, z]: AutoMovieVector3Tuple = outerRest[s]!;
      writeDelta(
        s,
        [x + shift[0], y + shift[1], z + shift[2]],
        outerRest[s]!,
        outerSize[s]!,
        outerDelta,
      );
    }
    const result: Map<number, AutoMovieVector3Tuple> = new Map();
    if (!hasOuter) return result;
    const far: Float64Array = solveOuter();
    const [cx, cy, cz]: readonly [number, number, number] = side.centre;
    const outerRadius = side.radius.bound?.maxRadius ?? Infinity;
    for (let idx: number = 0; idx < faceCount; ++idx) {
      const v: number = faceVerts[idx]!;
      const i: number = 4 * faceUnknown[idx]!;
      const outW: number = faceOutW[idx]!;
      const [dx, dy, dz]: AutoMovieVector3Tuple = turned(
        idx,
        far[i]! * outW,
        far[i + 1]! * outW,
        far[i + 2]! * outW,
      );
      const carriedDistance = faceSize[idx]! + far[i + 3]! * outW;
      const distance = carriedDistance > outerRadius
        ? carriedDistance
        : Math.max(side.radius(dx, dy, dz), carriedDistance);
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

/** What an edge asked of the field, and the motion that it got. */
interface IAnswer {
  readonly load: Float64Array;
  readonly motion: Float64Array;
}
