import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieRigidTransform,
  IAutoMovieShapeWeight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanPlacedRig } from "../skin-rig/IHumanPlacedRig";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { matchHumanShapes } from "../skin-rig/matchHumanShapes";
import { reflectHumanShape } from "../skin-rig/reflectHumanShape";
import { weighHumanExpression } from "../skin-rig/weighHumanExpression";
import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import type { HumanLidMotion } from "./HumanLidMotion";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import type { IHumanLidSurface } from "./IHumanLidSurface";
import type { IHumanLidTargetInput } from "./IHumanLidTargetInput";
import { conformHumanLid } from "./conformHumanLid";
import { listHumanLidGroups } from "./listHumanLidGroups";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { listHumanLidShares } from "./listHumanLidShares";
import { listHumanLidStops } from "./listHumanLidStops";
import { matchHumanLidSides } from "./matchHumanLidSides";
import { nameHumanLidGroup } from "./nameHumanLidGroup";

/**
 * The lids' skin targets: what the lid helpers' turn about the globe leaves of the
 * lids' motion under the lid channels and the gaze, and what the lid channels move on
 * the face beyond the lids.
 *
 * A lid vertex turned about the globe centre keeps its distance from it, but
 * the globe is no sphere: the cornea bulges past the sclera and the sulcus at
 * the limbus dips below it, so a lid turned over the cornea would enter it
 * and one turned off it would lift. The lids rest on the globe at a
 * clearance. A bound aperture carries the lining and surrounding
 * skin in globe coordinates. Outside this surface, a vertex follows its
 * radial clearance as far as it rests on the globe (`conformHumanLid`) and its turned
 * place beyond. Read the surface in the turned eye's frame.
 *
 * Pose space deformation keys that move (Lewis, Cordner and Fong 2000):
 * sample the channels of `listHumanLidStops` at their own weights, with both
 * lids placed together, and each way of the gaze. Then sample the motions that act
 * together (`listHumanLidGroups`), pairs first, and keep the groups whose sum misses
 * the lids by more than the accuracy of the skin. A larger group is sampled where
 * every smaller one in it needed a shape. A channel that closes the lids alone closes
 * them whatever else asks of them, so its groups take its own lid angles where the
 * joints stop short of contact. Each key stores the residual shift by the inverse of
 * the skinning's linear part at its key, and a piecewise-linear driver of the helper's
 * or the eye's angle raises it from zero at the neighbouring keys to one at its own,
 * the last key holding.
 *
 * A carried target of a lid channel keeps the channel's name and only the face beyond
 * the lids: a vertex keeps its carried shift outside the bound port. On a point cloud,
 * the complement of radial conformity remains to be applied here.
 *
 * @param input The lids' rig and the rig of the whole skin, the rest skin and its weights, the
 *   carried targets, the turns of the gaze and the target storer.
 * @returns Lid channels and their lid and gaze correctives.
 */
export function prepareHumanLidTargets(
  input: IHumanLidTargetInput,
): IAutoMovieMeshMorphTarget[] {
  const start: number = input.onSubStage === undefined ? 0 : performance.now();
  const {
    accuracy,
    rig,
    skin: { poser, rest: restBones, place: placeRig },
    positions,
    onSubStage,
  }: IHumanLidTargetInput = input;
  const leastShift: number = leastHumanShift(accuracy);
  let directTargets: number = 0;
  let drivenTargets: number = 0;
  let reflectedTargets: number = 0;
  let twinSidesMatched: number = 0;
  let twinDirectMatched: number = 0;
  let surfaceProjects: number = 0;
  let surfaceExtends: number = 0;
  const vertexCount: number = positions.length / 3;
  const linkOf = (name: string): number => restBones.findIndex(
    ({ bone }): boolean => bone === name,
  );
  const slotOf: Map<string, number> = new Map(
    input.palette.map((j: string, i: number): [string, number] => [j, i]),
  );
  const targets: IAutoMovieMeshMorphTarget[] = [];
  // Use direct indexing for a dense face. With a distant body the same
  // workspace instead holds the larger eye, growing only for actual
  // carried shifts and normal neighbours encountered in prior targets.
  const support = rig.sides.reduce((n, side) => Math.max(n, side.vertices.length), 0);
  // Bound the index by the storage of the three displacement vectors
  // (shift, previous position and normal) on the two eyes together.
  const budget = rig.sides.reduce((bytes, side) =>
    bytes + 3 * 3 * Float64Array.BYTES_PER_ELEMENT * side.vertices.length, 0);
  const sparse = vertexCount * Int32Array.BYTES_PER_ELEMENT > budget
    ? new Map<number, number>()
    : undefined;
  const slots = !sparse && 2 * support < vertexCount ? new Int32Array(vertexCount).fill(-1) : undefined;
  const packed: boolean = sparse !== undefined || slots !== undefined;
  let used: number = 0;
  const slotOfVertex = packed ? (v: number): number | undefined => {
    const row: number = rowOf(v);
    return row < 0 ? undefined : row;
  } : undefined;
  const rows = packed ? support : vertexCount;
  const shareSlot = new Int32Array(rows).fill(-1);
  const nearMask = new Uint8Array(rows);
  const faceWeight = new Float64Array(rows).fill(1);
  let shift = new Float64Array(3 * rows);
  let priorPos = new Float64Array(3 * rows);
  let priorNorm = new Float64Array(3 * rows);
  let priorMark = new Uint8Array(rows);
  const priorTouched: number[] = [];

  /** A read outside the support is a zero displacement. */
  function rowOf(v: number): number {
    return slots ? slots[v] ?? -1 : sparse ? sparse.get(v) ?? -1 : v;
  }

  /** Only writes may enlarge the arrays, never a normal query during shading. */
  function include(v: number): number {
    if (!packed) return v;
    const known: number = rowOf(v);
    if (known >= 0) return known;
    const row: number = used++;
    if (slots) slots[v] = row;
    else sparse!.set(v, row);
    if (row === priorMark.length) {
      const capacity = Math.min(vertexCount, Math.max(1, row * 2));
      const grow = (source: Float64Array) => {
        const result = new Float64Array(3 * capacity);
        result.set(source);
        return result;
      };
      shift = grow(shift);
      priorPos = grow(priorPos);
      priorNorm = grow(priorNorm);
      const marks = new Uint8Array(capacity);
      marks.set(priorMark);
      priorMark = marks;
    }
    return row;
  }

  function clearPrior(): void {
    for (const row of priorTouched) {
      priorMark[row] = 0;
      const start = 3 * row;
      priorPos[start] = priorPos[start + 1] = priorPos[start + 2] = 0;
      priorNorm[start] = priorNorm[start + 1] = priorNorm[start + 2] = 0;
    }
    priorTouched.length = 0;
  }

  function clearMoved(moved: readonly number[]): void {
    for (const v of moved) {
      const start = 3 * rowOf(v);
      shift[start] = shift[start + 1] = shift[start + 2] = 0;
    }
  }
  /** The rest place of a vertex. */
  function restOf(v: number): IAutoMovieVector3 {
    return {
      x: positions[3 * v]!,
      y: positions[3 * v + 1]!,
      z: positions[3 * v + 2]!,
    };
  }
  const carriedByName: Map<string, IAutoMovieMeshMorphTarget> = new Map();
  for (const t of input.carried) carriedByName.set(t.name, t);

  // Capture both eyes before jawOpen reorders or quantizes any skin rows.
  // Each key needs only this pair of helper shares per supported vertex.
  const stride: number =
    vertexCount > 0 ? input.boneIndices.length / vertexCount : 4;
  const shares: Float64Array[] = [];
  for (const side of rig.sides) {
    const upperSlot: number = slotOf.get(side.upper)!;
    const lowerSlot: number = slotOf.get(side.lower)!;
    const pair: Float64Array = new Float64Array(2 * side.vertices.length);
    for (let i: number = 0; i < side.vertices.length; ++i) {
      const start: number = stride * side.vertices[i]!;
      for (let s: number = start; s < start + stride; ++s) {
        const b: number = input.boneIndices[s]!;
        if (b === upperSlot) pair[2 * i]! += input.weights[s]!;
        else if (b === lowerSlot) pair[2 * i + 1]! += input.weights[s]!;
      }
    }
    shares.push(pair);
  }

  // What the first eye gave at each pose, for the second one to take where it is its reflection.
  const solved: ILidPose[][] = [];
  const told: ReadonlyMap<string, IAutoMovieMeshMorphTarget>[] = [];
  for (let eye: number = 0; eye < rig.sides.length; ++eye) {
    const side: IHumanLidRig.ISide = rig.sides[eye]!;
    const pair: Float64Array = shares[eye]!;
    const poses: ILidPose[] = [];
    solved.push(poses);
    let twin: readonly ILidPose[] | undefined =
      eye > 0 && input.partners !== undefined &&
        matchHumanLidSides(rig.sides[0]!, side, [shares[0]!, pair], input.partners, leastShift)
        ? solved[0]
        : undefined;
    if (twin !== undefined) twinSidesMatched = 1;
    const [cx, cy, cz] = side.centre;
    const [eyeLink, upperLink, lowerLink]: number[] = [side.eye, side.upper, side.lower].map(
      linkOf,
    );
    const suffix: string = HUMAN_JOINT_TABLE.get(side.eye)?.side === "left"
      ? "Left"
      : "Right";

    // Only a vertex in the deforming band needs its clearance at every key.
    // Store near vertices in flat typed arrays and deduplicate unique
    // (upper, lower) helper weight pairs once per eye to avoid per-key Sets/Maps.
    const nearVertsList: number[] = [];
    const nearGapList: number[] = [];
    const nearConformList: number[] = [];
    const nearRadialList: number[] = [];
    // The blend and every clearance sample use the same pair of helper
    // shares. Index that pair directly instead of building a second row
    // of weights and translating it for every point of every pose.
    const uniqueUpperList: number[] = [];
    const uniqueLowerList: number[] = [];
    const pairIndex: Map<number, Map<number, number>> = new Map();
    side.vertices.forEach((v: number, i: number): void => {
      const row = include(v);
      const gap: number = side.gaps[i]!;
      const conform: number = conformHumanLid(gap);
      const bound: boolean = side.surface?.vertices.has(v) ?? false;
      if (conform > 0 || bound) {
        nearMask[row] = 1;
        nearVertsList.push(v);
        nearGapList.push(gap);
        nearConformList.push(conform);
        nearRadialList.push(bound ? 0 : 1);
      }
      const upperW: number = pair[2 * i]!;
      const lowerW: number = pair[2 * i + 1]!;
      if (upperW + lowerW > 0) {
        let byLower: Map<number, number> | undefined = pairIndex.get(upperW);
        if (byLower === undefined) {
          byLower = new Map();
          pairIndex.set(upperW, byLower);
        }
        let uIdx: number | undefined = byLower.get(lowerW);
        if (uIdx === undefined) {
          uIdx = uniqueUpperList.length;
          byLower.set(lowerW, uIdx);
          uniqueUpperList.push(upperW);
          uniqueLowerList.push(lowerW);
        }
        shareSlot[row] = uIdx;
      }
      faceWeight[row] = bound ? 0 : 1 - conform;
    });
    const nearCount: number = nearVertsList.length;
    const nearVerts: Int32Array = Int32Array.from(nearVertsList);
    const nearRest: IAutoMovieVector3[] = nearVertsList.map(restOf);
    const nearGap: Float64Array = Float64Array.from(nearGapList);
    const nearConform: Float64Array = Float64Array.from(nearConformList);
    const nearRadial: Uint8Array = Uint8Array.from(nearRadialList);
    const uniqueCount: number = uniqueUpperList.length;
    const uniqueUpper: Float64Array = Float64Array.from(uniqueUpperList);
    const uniqueLower: Float64Array = Float64Array.from(uniqueLowerList);
    // Only the quaternion hemisphere depends on the pose. Preserve the
    // same dominant link on ties and normalize its three weights once.
    const dominant = new Uint8Array(uniqueCount);
    const scales = new Float64Array(3 * uniqueCount);
    for (let u = 0; u < uniqueCount; ++u) {
      const upper = uniqueUpper[u]!;
      const lower = uniqueLower[u]!;
      const still = 1 - upper - lower;
      const largest = Math.max(still, upper, lower);
      dominant[u] = largest === still ? 0 : largest === upper ? 1 : 2;
      scales[3 * u] = still / largest;
      scales[3 * u + 1] = upper / largest;
      scales[3 * u + 2] = lower / largest;
    }
    const uniqueBlends: Float64Array = new Float64Array(12 * uniqueCount);
    const wantedBlends: Float64Array = new Float64Array(12 * uniqueCount);
    // Pre-allocate reusable per-eye sample objects and Map so `store()` avoids
    // reallocating thousands of `{ point, posed }` objects on every pose key.
    const samples: Map<number, IHumanLidSample> = new Map();
    const nearSamples: IHumanLidSample[] = new Array<IHumanLidSample>(
      nearCount,
    );
    for (let ni: number = 0; ni < nearCount; ++ni) {
      const v: number = nearVerts[ni]!;
      const sSlot: number = shareSlot[rowOf(v)]!;
      const entry: IHumanLidSample = {
        point: [0, 0, 0],
        upper: sSlot >= 0 ? uniqueUpper[sSlot]! : 0,
        lower: sSlot >= 0 ? uniqueLower[sSlot]! : 0,
        gap: nearGap[ni]!,
        conform: nearConform[ni]!,
        posed: [0, 0, 0],
      };
      nearSamples[ni] = entry;
      samples.set(v, entry);
    }
    const extraSampleVerts: number[] = [];

    // Keep the carried target sparse. Outside this eye's band every vertex
    // on its half of the face takes the entire displacement.
    function carried(name: string): Map<number, AutoMovieVector3Tuple> {
      const target: IAutoMovieMeshMorphTarget | undefined =
        carriedByName.get(name);
      const field: Map<number, AutoMovieVector3Tuple> = new Map();
      if (target === undefined) return field;
      const tPos: readonly number[] | Float32Array = target.positions;
      const tIdx: readonly number[] | Uint32Array | null | undefined =
        target.indices;
      const rowCount: number = tPos.length / 3;
      const signCz: number = Math.sign(cz);
      for (let row: number = 0; row < rowCount; ++row) {
        const v: number = tIdx ? tIdx[row]! : row;
        if (Math.sign(positions[3 * v + 2]!) !== signCz) continue;
        const w: number = faceWeight[rowOf(v)] ?? 1;
        if (w === 0) continue;
        const rOff: number = 3 * row;
        const x: number = w * tPos[rOff]!;
        const y: number = w * tPos[rOff + 1]!;
        const z: number = w * tPos[rOff + 2]!;
        if (x !== 0 || y !== 0 || z !== 0) field.set(v, [x, y, z]);
      }
      return field;
    }

    // Every realized skin is indexed and every constructed pocket has both
    // margins, so each of its sides carries a lid surface (`weighHumanLids`).
    // A side bound without an aperture keeps its samples where they are placed.
    const surface: IHumanLidSurface | undefined = side.surface;
    const driven: IAutoMovieMeshMorphTarget[] = [];
    // Larger groups need only the two stopped angles of a retained subgroup.
    const kept: Map<string, { upper: number; lower: number }> = new Map();
    const read: ((posed: IHumanPlacedRig["posed"]) => number)[] = [];
    const expressions: Map<string, IAutoMovieMeshMorphTarget> = new Map();
    told.push(expressions);
    /** Where a pose takes the globe's centre and its three half axes with each joint, as the right side has it. */
    function marksOf(...rigs: readonly IHumanPlacedRig[]): number[] {
      const out: number = Math.sign(cz);
      return rigs.flatMap(({ bones }): number[] =>
        [upperLink!, lowerLink!, eyeLink!].flatMap((link: number): number[] => {
          const place: ILidMotion["place"] = prepareMotion(motionOf(restBones[link]!, bones[link]!)).place;
          return [[0, 0, 0], [side.equator, 0, 0], [0, side.equator, 0], [0, 0, out * side.equator]].flatMap(
            ([x, y, z]): number[] => {
              const at: IAutoMovieVector3 = place({
                x: cx + x!,
                y: cy + y!,
                z: cz + z!,
              });
              return [at.x, at.y, out * at.z];
            },
          );
        }),
      );
    }
    /** Compile a target's 1-to-3 piecewise-linear driver factors directly against `poser.valueOf`. */
    function compileWeightReader(
      target: IAutoMovieMeshMorphTarget,
    ): (posed: IHumanPlacedRig["posed"]) => number {
      const factors: readonly IAutoMovieShapeWeight.IFactor[] =
        target.weight?.factors ?? [];
      if (factors.length === 0) return (): number => 0;
      const compiled: readonly {
        readonly readValue: (posed: IHumanPlacedRig["posed"]) => number;
        readonly points: readonly IAutoMovieDrivenCurvePoint[];
      }[] = factors.map((factor) => ({
        readValue:
          poser.valueOf(factor.coordinate) ?? ((): number => 0),
        points: factor.curve.points,
      }));
      return (posed: IHumanPlacedRig["posed"]): number => {
        let product: number = 1;
        for (let fi: number = 0; fi < compiled.length; ++fi) {
          const entry = compiled[fi]!;
          const x: number = entry.readValue(posed);
          const pts = entry.points;
          const n: number = pts.length;
          let y: number;
          if (n === 0) {
            y = 0;
          } else if (x <= pts[0]!.source) {
            y = pts[0]!.output;
          } else if (x >= pts[n - 1]!.source) {
            y = pts[n - 1]!.output;
          } else {
            y = pts[n - 1]!.output;
            for (let pi: number = 1; pi < n; ++pi) {
              const right = pts[pi]!;
              if (x <= right.source) {
                const left = pts[pi - 1]!;
                const span: number = right.source - left.source;
                y = span === 0
                  ? right.output
                  : left.output + ((x - left.source) / span) * (right.output - left.output);
                break;
              }
            }
          }
          if (y === 0) return 0;
          product *= y;
        }
        return product;
      };
    }
    /** Keep a shape of this eye, and let the poses after it subtract it. */
    function keep(target: IAutoMovieMeshMorphTarget): void {
      targets.push(target);
      driven.push(target);
      if (onSubStage !== undefined) ++drivenTargets;
      read.push(compileWeightReader(target));
    }
    function accumulate(
      active: Map<number, IHumanLidShift>,
      target: IAutoMovieMeshMorphTarget,
      weight: number,
    ): void {
      if (weight === 0) return;
      const tIdx: readonly number[] | Uint32Array = target.indices!;
      const tPos: readonly number[] | Float32Array = target.positions;
      const tNorm: readonly number[] | Float32Array = target.normals!;
      for (let row: number = 0; row < tIdx.length; ++row) {
        const v: number = tIdx[row]!;
        let sum: IHumanLidShift | undefined = active.get(v);
        if (sum === undefined) {
          sum = { position: [0, 0, 0], normal: [0, 0, 0] };
          active.set(v, sum);
        }
        const rOff: number = 3 * row;
        sum.position[0] = sum.position[0]! + weight * tPos[rOff]!;
        sum.position[1] = sum.position[1]! + weight * tPos[rOff + 1]!;
        sum.position[2] = sum.position[2]! + weight * tPos[rOff + 2]!;
        sum.normal[0] = sum.normal[0]! + weight * tNorm[rOff]!;
        sum.normal[1] = sum.normal[1]! + weight * tNorm[rOff + 1]!;
        sum.normal[2] = sum.normal[2]! + weight * tNorm[rOff + 2]!;
      }
    }
    /** Store what a pose lacks. It returns whether that was more than the tolerance. */
    function store(
      name: string,
      placed: IHumanPlacedRig,
      factors: readonly IAutoMovieShapeWeight.IFactor[],
      channels: readonly string[] = [],
      level: number = 1,
      wanted: IHumanPlacedRig = placed,
      tolerance: number = 0,
    ): boolean {
      const marks: number[] = marksOf(placed, wanted);
      const known: ILidPose | undefined = twin?.[poses.length];
      if (
        known !== undefined &&
        marks.every((at: number, i: number): boolean => Math.abs(at - known.marks[i]!) <= leastShift)
      ) {
        const across: ReturnType<typeof reflectHumanShape> =
          known.target === undefined
            ? undefined
            : reflectHumanShape(known.target, input.partners!);
        if (known.target === undefined || across !== undefined) {
          const pierced: number[] = known.pierced.map(
            (v: number): number => input.partners![v]!,
          );
          for (const v of pierced) surface!.pierced.add(v);
          const target: IAutoMovieMeshMorphTarget | undefined =
            across === undefined
              ? undefined
              : { name, ...across, weight: { factors } };
          poses.push({ marks, target, pierced });
          if (target === undefined) return false;
          if (onSubStage !== undefined) ++reflectedTargets;
          keep(target);
          return true;
        }
      }
      twin = undefined;
      const piercedBefore: number = surface?.pierced.size ?? 0;
      const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        restBones[eyeLink!]!.worldRotation,
        AutoMovieGeometryQuaternion.inverse(
          placed.bones[eyeLink!]!.worldRotation,
        ),
      );
      const intoEye = (x: number, y: number, z: number): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(inverse, { x, y, z });
      let radius: IHumanGlobeRadius;
      if (
        inverse.x === 0 &&
        inverse.y === 0 &&
        inverse.z === 0 &&
        inverse.w === 1
      ) {
        radius = side.radius;
      } else {
        radius = (x: number, y: number, z: number): number => {
          const p: IAutoMovieVector3 = intoEye(x, y, z);
          return side.radius(p.x, p.y, p.z);
        };
        const baseBound: IHumanGlobeRadiusBound | undefined = side.radius.bound;
        if (baseBound !== undefined) {
          const bound: IHumanGlobeRadiusBound = {
            maxRadius: baseBound.maxRadius,
            maxAlongSegment(
              px: number,
              py: number,
              pz: number,
              qx: number,
              qy: number,
              qz: number,
            ): number {
              const p: IAutoMovieVector3 = intoEye(px, py, pz);
              const q: IAutoMovieVector3 = intoEye(qx, qy, qz);
              return baseBound.maxAlongSegment(p.x, p.y, p.z, q.x, q.y, q.z);
            },
          };
          Object.assign(radius, { bound });
        }
      }
      const turn = ({ bones }: IHumanPlacedRig, blends: Float64Array): void => {
        const m1: IAutoMovieRigidTransform = motionOf(restBones[upperLink!]!, bones[upperLink!]!);
        const m2: IAutoMovieRigidTransform = motionOf(restBones[lowerLink!]!, bones[lowerLink!]!);
        const q1x: number = m1.rotation.x, q1y: number = m1.rotation.y, q1z: number = m1.rotation.z, q1w: number = m1.rotation.w;
        const t1x: number = m1.position.x, t1y: number = m1.position.y, t1z: number = m1.position.z;
        const d1x: number = t1x * q1w + t1y * q1z - t1z * q1y;
        const d1y: number = -t1x * q1z + t1y * q1w + t1z * q1x;
        const d1z: number = t1x * q1y - t1y * q1x + t1z * q1w;
        const d1w: number = -t1x * q1x - t1y * q1y - t1z * q1z;
        const q2x: number = m2.rotation.x, q2y: number = m2.rotation.y, q2z: number = m2.rotation.z, q2w: number = m2.rotation.w;
        const t2x: number = m2.position.x, t2y: number = m2.position.y, t2z: number = m2.position.z;
        const d2x: number = t2x * q2w + t2y * q2z - t2z * q2y;
        const d2y: number = -t2x * q2z + t2y * q2w + t2z * q2x;
        const d2z: number = t2x * q2y - t2y * q2x + t2z * q2w;
        const d2w: number = -t2x * q2x - t2y * q2y - t2z * q2z;
        const dot12: number = q1x * q2x + q1y * q2y + q1z * q2z + q1w * q2w;
        for (let u: number = 0; u < uniqueCount; ++u) {
          const heaviest = dominant[u]!;
          let s0 = scales[3 * u]!;
          let s1 = scales[3 * u + 1]!;
          let s2 = scales[3 * u + 2]!;
          if (heaviest === 0) {
            if (q1w < 0) s1 = -s1;
            if (q2w < 0) s2 = -s2;
          } else if (heaviest === 1) {
            if (q1w < 0) s0 = -s0;
            if (dot12 < 0) s2 = -s2;
          } else {
            if (q2w < 0) s0 = -s0;
            if (dot12 < 0) s1 = -s1;
          }
          const rx: number = s1 * q1x + s2 * q2x;
          const ry: number = s1 * q1y + s2 * q2y;
          const rz: number = s1 * q1z + s2 * q2z;
          const rw: number = s0 + s1 * q1w + s2 * q2w;
          const dx: number = s1 * d1x + s2 * d2x;
          const dy: number = s1 * d1y + s2 * d2y;
          const dz: number = s1 * d1z + s2 * d2z;
          const dw: number = s1 * d1w + s2 * d2w;
          const lenSq: number = rx * rx + ry * ry + rz * rz + rw * rw;
          const invLen: number = 1 / Math.sqrt(lenSq);
          const invSq: number = 1 / lenSq;
          const qx: number = rx * invLen;
          const qy: number = ry * invLen;
          const qz: number = rz * invLen;
          const qw: number = rw * invLen;
          const xx: number = qx * qx;
          const yy: number = qy * qy;
          const zz: number = qz * qz;
          const xy: number = qx * qy;
          const xz: number = qx * qz;
          const yz: number = qy * qz;
          const wx: number = qw * qx;
          const wy: number = qw * qy;
          const wz: number = qw * qz;
          const base: number = 12 * u;
          blends[base] = 1 - 2 * (yy + zz);
          blends[base + 1] = 2 * (xy - wz);
          blends[base + 2] = 2 * (xz + wy);
          blends[base + 3] = 2 * (xy + wz);
          blends[base + 4] = 1 - 2 * (xx + zz);
          blends[base + 5] = 2 * (yz - wx);
          blends[base + 6] = 2 * (xz - wy);
          blends[base + 7] = 2 * (yz + wx);
          blends[base + 8] = 1 - 2 * (xx + yy);
          blends[base + 9] = (rw * dx - dw * rx + ry * dz - rz * dy) * invSq;
          blends[base + 10] = (rw * dy - dw * ry + rz * dx - rx * dz) * invSq;
          blends[base + 11] = (rw * dz - dw * rz + rx * dy - ry * dx) * invSq;
        }
      };
      turn(placed, uniqueBlends);
      // The lids take their shape where `wanted` turns them. The placed joints
      // carry the shift there.
      const shaped: Float64Array = wanted === placed
        ? uniqueBlends
        : wantedBlends;
      if (shaped === wantedBlends) turn(wanted, wantedBlends);
      function blendBaseAt(v: number): number {
        const slot: number = shareSlot[rowOf(v)] ?? -1;
        return slot >= 0 ? 12 * slot : -1;
      }

      // For each pose-space example subtract the targets already active at
      // that example, including both lid helpers for gaze and combinations.

      for (let i: number = 0; i < driven.length; ++i) {
        const weight: number = read[i]!(placed.posed);
        if (weight === 0) continue;
        const target: IAutoMovieMeshMorphTarget = driven[i]!;
        const tIdx: readonly number[] | Uint32Array = target.indices!;
        const tPos: readonly number[] | Float32Array = target.positions;
        const tNorm: readonly number[] | Float32Array = target.normals!;
        for (let row: number = 0; row < tIdx.length; ++row) {
          const v: number = tIdx[row]!;
          const slot = include(v);
          if (priorMark[slot] === 0) {
            priorMark[slot] = 1;
            priorTouched.push(slot);
          }
          const vOff: number = 3 * slot;
          const rOff: number = 3 * row;
          priorPos[vOff] = priorPos[vOff]! + weight * tPos[rOff]!;
          priorPos[vOff + 1] = priorPos[vOff + 1]! + weight * tPos[rOff + 1]!;
          priorPos[vOff + 2] = priorPos[vOff + 2]! + weight * tPos[rOff + 2]!;
          priorNorm[vOff] = priorNorm[vOff]! + weight * tNorm[rOff]!;
          priorNorm[vOff +
            1] =
            priorNorm[vOff +
            1]! + weight * tNorm[rOff +
            1]!;
          priorNorm[vOff +
            2] =
            priorNorm[vOff +
            2]! + weight * tNorm[rOff +
            2]!;
        }
      }
      // Named facial targets are independent of the driven residual. Their
      // displacement sets the exterior boundary and their normal already
      // contributes to every fan with a directly displaced corner.
      const direct: Map<number, IHumanLidShift> = new Map();
      for (const channel of channels) {
        const target: IAutoMovieMeshMorphTarget | undefined = expressions.get(
          channel,
        );
        if (target !== undefined) accumulate(direct, target, level);
      }

      // The stop uses every point on both paths, including a canthus
      // beyond the radial band and without a surviving helper influence.
      const upperAngle: number = angle(wanted, side.upper);
      const lowerAngle: number = angle(wanted, side.lower);
      const closing: number = upperAngle - lowerAngle;
      // The joint stop's signed sum can differ by roundoff in degrees.
      const closed: boolean = closing >= side.contact - 1e-10;
      for (let ni: number = 0; ni < nearCount; ++ni) {
        const v: number = nearVerts[ni]!;
        const rest: IAutoMovieVector3 = nearRest[ni]!;
        const rx: number = rest.x;
        const ry: number = rest.y;
        const rz: number = rest.z;
        const b: number = blendBaseAt(v);
        let px: number;
        let py: number;
        let pz: number;
        if (b >= 0) {
          px = shaped[b]! * rx + shaped[b + 1]! * ry + shaped[b + 2]! * rz + shaped[b + 9]!;
          py = shaped[b + 3]! * rx + shaped[b + 4]! * ry + shaped[b + 5]! * rz + shaped[b + 10]!;
          pz = shaped[b + 6]! * rx + shaped[b + 7]! * ry + shaped[b + 8]! * rz + shaped[b + 11]!;
        } else {
          px = rx;
          py = ry;
          pz = rz;
        }
        let sx: number = px - cx;
        let sy: number = py - cy;
        let sz: number = pz - cz;
        const gap: number = nearGap[ni]!;
        const c: number = nearConform[ni]!;
        if (nearRadial[ni] === 1) {
          const r: number = AutoMovieGeometryMath.hypot(sx, sy, sz);
          const scale: number = 1 + (c * (radius(sx, sy, sz) + gap - r)) / r;
          sx *= scale;
          sy *= scale;
          sz *= scale;
        }
        const entry: IHumanLidSample = nearSamples[ni]!;
        entry.point[0] = sx;
        entry.point[1] = sy;
        entry.point[2] = sz;
        if (shaped === uniqueBlends || b < 0) {
          entry.posed[0] = px;
          entry.posed[1] = py;
          entry.posed[2] = pz;
        } else {
          entry.posed[0] = uniqueBlends[b]! * rx + uniqueBlends[b + 1]! * ry + uniqueBlends[b + 2]! * rz + uniqueBlends[b + 9]!;
          entry.posed[1] = uniqueBlends[b + 3]! * rx + uniqueBlends[b + 4]! * ry + uniqueBlends[b + 5]! * rz + uniqueBlends[b + 10]!;
          entry.posed[2] = uniqueBlends[b + 6]! * rx + uniqueBlends[b + 7]! * ry + uniqueBlends[b + 8]! * rz + uniqueBlends[b + 11]!;
        }
      }
      extraSampleVerts.length = 0;
      // Lids that take their shape elsewhere than their joints stand take it whole.
      if (shaped === wantedBlends)
        for (const v of side.vertices) {
          const row = rowOf(v);
          const sSlot: number = shareSlot[row]!;
          if (sSlot < 0 || nearMask[row] === 1) continue;
          const vOff: number = 3 * v;
          const rx: number = positions[vOff]!;
          const ry: number = positions[vOff + 1]!;
          const rz: number = positions[vOff + 2]!;
          const b: number = 12 * sSlot;
          const px: number = shaped[b]! * rx + shaped[b + 1]! * ry + shaped[b + 2]! * rz + shaped[b + 9]!;
          const py: number = shaped[b + 3]! * rx + shaped[b + 4]! * ry + shaped[b + 5]! * rz + shaped[b + 10]!;
          const pz: number = shaped[b + 6]! * rx + shaped[b + 7]! * ry + shaped[b + 8]! * rz + shaped[b + 11]!;
          const ox: number = uniqueBlends[b]! * rx + uniqueBlends[b + 1]! * ry + uniqueBlends[b + 2]! * rz + uniqueBlends[b + 9]!;
          const oy: number = uniqueBlends[b + 3]! * rx + uniqueBlends[b + 4]! * ry + uniqueBlends[b + 5]! * rz + uniqueBlends[b + 10]!;
          const oz: number = uniqueBlends[b + 6]! * rx + uniqueBlends[b + 7]! * ry + uniqueBlends[b + 8]! * rz + uniqueBlends[b + 11]!;
          extraSampleVerts.push(v);
          samples.set(v, {
            point: [px - cx, py - cy, pz - cz],
            upper: uniqueUpper[sSlot]!,
            lower: uniqueLower[sSlot]!,
            gap: Infinity,
            conform: 0,
            posed: [ox, oy, oz],
          });
        }
      if (surface !== undefined) {
        if (onSubStage !== undefined) ++surfaceProjects;
        surface.project(
          samples,
          radius,
          closed ? 1 : closing / side.contact,
          (upperAngle + lowerAngle) * Math.PI / 360,
          direct,
        );
      }

      const moved: number[] = [];
      let greatest: number = 0;
      const hasDirect: boolean = direct.size > 0;
      for (const [v, sample] of samples) {
        const dx: number = cx + sample.point[0] - sample.posed[0];
        const dy: number = cy + sample.point[1] - sample.posed[1];
        const dz: number = cz + sample.point[2] - sample.posed[2];
        const b: number = blendBaseAt(v);
        let bx: number;
        let by: number;
        let bz: number;
        if (b >= 0) {
          bx = uniqueBlends[b]! * dx + uniqueBlends[b + 3]! * dy + uniqueBlends[b + 6]! * dz;
          by = uniqueBlends[b + 1]! * dx + uniqueBlends[b + 4]! * dy + uniqueBlends[b + 7]! * dz;
          bz = uniqueBlends[b + 2]! * dx + uniqueBlends[b + 5]! * dy + uniqueBlends[b + 8]! * dz;
        } else {
          bx = dx;
          by = dy;
          bz = dz;
        }
        const slot = rowOf(v);
        if (priorMark[slot] === 1) {
          const vOff: number = 3 * slot;
          bx -= priorPos[vOff]!;
          by -= priorPos[vOff + 1]!;
          bz -= priorPos[vOff + 2]!;
        }
        // Only vertices inside `surface.vertices` had `direct` incorporated by
        // `surface.project`. Outside it, subtracting `direct` would cancel the
        // direct channel beyond the orbital rim.
        if (hasDirect && surface?.vertices.has(v)) {
          const directShift: AutoMovieVector3Tuple | undefined =
            direct.get(v)?.position;
          if (directShift !== undefined) {
            bx -= directShift[0];
            by -= directShift[1];
            bz -= directShift[2];
          }
        }
        // Keep globe-conforming lid vertices to a nanometre so cornea clearance
        // holds; orbital skin beyond that band uses the sparse shift cutoff
        // (`leastHumanShift`).
        const far: number = AutoMovieGeometryMath.hypot(bx, by, bz);
        if (far > greatest) greatest = far;
        if (far <= (sample.conform === 1 ? 1e-9 : leastShift)) continue;
        const vOff: number = 3 * (slot < 0 ? include(v) : slot);
        shift[vOff] = bx;
        shift[vOff + 1] = by;
        shift[vOff + 2] = bz;
        moved.push(v);
      }
      for (let ei: number = 0; ei < extraSampleVerts.length; ++ei)
        samples.delete(extraSampleVerts[ei]!);
      const pierced: readonly number[] = [...(surface?.pierced ?? [])].slice(
        piercedBefore,
      );
      if (moved.length === 0 || greatest <= tolerance) {
        poses.push({ marks, target: undefined, pierced });
        clearMoved(moved);
        clearPrior();
        return false;
      }
      moved.sort((a: number, b: number): number => a - b);
      const stored: ReturnType<typeof input.shape> = input.shape(shift, moved, {
        at: (v: number, out: number[]): void => {
          const vOff: number = 3 * rowOf(v);
          const faceShiftPos: AutoMovieVector3Tuple | undefined = hasDirect
            ? direct.get(v)?.position
            : undefined;
          const pOff: number = 3 * v;
          const rx: number = positions[pOff]! + (vOff < 0 ? 0 : shift[vOff]! + priorPos[vOff]!) + (faceShiftPos?.[0] ?? 0);
          const ry: number = positions[pOff + 1]! + (vOff < 0 ? 0 : shift[vOff + 1]! + priorPos[vOff + 1]!) + (faceShiftPos?.[1] ?? 0);
          const rz: number = positions[pOff + 2]! + (vOff < 0 ? 0 : shift[vOff + 2]! + priorPos[vOff + 2]!) + (faceShiftPos?.[2] ?? 0);
          const b: number = blendBaseAt(v);
          if (b >= 0) {
            out[0] = uniqueBlends[b]! * rx + uniqueBlends[b + 1]! * ry + uniqueBlends[b + 2]! * rz + uniqueBlends[b + 9]!;
            out[1] = uniqueBlends[b + 3]! * rx + uniqueBlends[b + 4]! * ry + uniqueBlends[b + 5]! * rz + uniqueBlends[b + 10]!;
            out[2] = uniqueBlends[b + 6]! * rx + uniqueBlends[b + 7]! * ry + uniqueBlends[b + 8]! * rz + uniqueBlends[b + 11]!;
          } else {
            out[0] = rx;
            out[1] = ry;
            out[2] = rz;
          }
        },
        back: (v: number, normal: readonly number[], out: number[]): void => {
          const nx: number = normal[0]!;
          const ny: number = normal[1]!;
          const nz: number = normal[2]!;
          const b: number = blendBaseAt(v);
          if (b >= 0) {
            out[0] = uniqueBlends[b]! * nx + uniqueBlends[b + 3]! * ny + uniqueBlends[b + 6]! * nz;
            out[1] = uniqueBlends[b + 1]! * nx + uniqueBlends[b + 4]! * ny + uniqueBlends[b + 7]! * nz;
            out[2] = uniqueBlends[b + 2]! * nx + uniqueBlends[b + 5]! * ny + uniqueBlends[b + 8]! * nz;
          } else {
            out[0] = nx;
            out[1] = ny;
            out[2] = nz;
          }
        },
      }, slotOfVertex);
      const storedIndices: readonly number[] = stored.indices;
      const storedNormals: number[] = stored.normals;
      for (let row: number = 0; row < storedIndices.length; ++row) {
        const v: number = storedIndices[row]!;
        const vOff: number = 3 * rowOf(v);
        const rOff: number = 3 * row;
        const faceNorm: AutoMovieVector3Tuple | undefined = hasDirect
          ? direct.get(v)?.normal
          : undefined;
        storedNormals[rOff] =
          storedNormals[rOff]! - ((vOff < 0 ? 0 : priorNorm[vOff]!) + (faceNorm?.[0] ?? 0));
        storedNormals[rOff + 1] =
          storedNormals[rOff + 1]! -
          ((vOff < 0 ? 0 : priorNorm[vOff + 1]!) + (faceNorm?.[1] ?? 0));
        storedNormals[rOff + 2] =
          storedNormals[rOff + 2]! -
          ((vOff < 0 ? 0 : priorNorm[vOff + 2]!) + (faceNorm?.[2] ?? 0));
      }
      clearPrior();
      const target: IAutoMovieMeshMorphTarget = {
        name,
        ...stored,
        weight: { factors },
      };
      clearMoved(moved);
      poses.push({ marks, target, pierced });
      keep(target);
      return true;
    }

    // The lid channels, the cheek's raise among them, keep the face beyond
    // the lids and extend harmonically across the orbital skin patch (zero on
    // the lids' edges, C¹ smooth at the outer rim) so cheekSquint and blink never
    // form a step cliff or diagonal hatching seam along the orbital boundary.
    for (const [channel] of listHumanLidShares()) {
      const name: string = `${channel}${suffix}`;
      const field: Map<number, AutoMovieVector3Tuple> = carried(name);
      if (surface !== undefined && field.size !== 0) {
        if (onSubStage !== undefined) ++surfaceExtends;
        for (const [v, delta] of surface.extend(field)) {
          if (
            AutoMovieGeometryMath.hypot(delta[0], delta[1], delta[2]) >
            leastShift
          )
            field.set(v, delta);
        }
      }
      const moved: number[] = [];
      for (const [v, [sx, sy, sz]] of field) {
        if (AutoMovieGeometryMath.hypot(sx, sy, sz) <= leastShift) continue;
        const offset = 3 * include(v);
        shift[offset] = sx;
        shift[offset + 1] = sy;
        shift[offset + 2] = sz;
        moved.push(v);
      }
      if (moved.length !== 0) {
        const target: IAutoMovieMeshMorphTarget = {
          name,
          ...input.shape(shift, moved, undefined, slotOfVertex),
        };
        expressions.set(name, target);
        targets.push(target);
        if (onSubStage !== undefined) ++directTargets;
      }
      clearMoved(moved);
    }

    // The poses start from these shapes, so they have to be reflections as well
    // over the vertices (and 1-ring) that this eye's driven keys actually read.
    if (twin !== undefined && !listHumanLidShares().every((
      [channel],
    ): boolean => {
      const own: IAutoMovieMeshMorphTarget | undefined = expressions.get(`${channel}${suffix}`);
      const other: IAutoMovieMeshMorphTarget | undefined =
        told[0]!.get(`${channel}${suffix === "Left" ? "Right" : "Left"}`);
      return own === undefined || other === undefined
        ? own === other
        : matchDirectOnSupport(
            other,
            own,
            input.partners!,
            leastShift,
            rig.sides[0]!.support,
            side.support,
          );
    })) twin = undefined;
    if (twin !== undefined) twinDirectMatched = 1;

    const channels = [...rig.expressionJoints, ...input.gaze];
    const rows = listHumanLidStops(
      side.eye === "leftEye" ? "left" : "right",
      channels,
      side.contact,
    );
    const motions: readonly HumanLidMotion[] = listHumanLidMotions(
      side.eye,
      channels,
      rows,
    );
    /** The lids and the eye under some motions at full strength, each channel at its own weight. */
    function together(
      moving: readonly HumanLidMotion[],
      share: number = 1,
    ): IHumanPlacedRig {
      return placeRig(
        moving.map((motion: HumanLidMotion): IAutoMovieRigPose.IValue =>
          "axis" in motion
            ? {
                coordinate: { of: side.eye, axis: motion.axis },
                value: share * motion.angle,
              }
            : { coordinate: { of: motion.name }, value: share },
        ),
      );
    }
    const alone: ReadonlyMap<HumanLidMotion, IHumanPlacedRig> = new Map(
      motions.map(
        (motion: HumanLidMotion): [HumanLidMotion, IHumanPlacedRig] => [
          motion,
          together([motion]),
        ],
      ),
    );
    function keyPose(motion: HumanLidMotion, share: number): IHumanPlacedRig {
      return share === 1 ? alone.get(motion)! : together([motion], share);
    }
    function shutBy(pose: IHumanPlacedRig): boolean {
      return angle(pose, side.upper) - angle(pose, side.lower) >=
        side.contact - 1e-10;
    }
    /** Where a lid stands in a pose, if that lies on its way to an angle. */
    function onTheWay(at: number, end: number): number {
      return at * end > 0 ? at : 0;
    }

    for (const row of rows) {
      const channel: string = `${row.channel}${suffix}`;
      const own: HumanLidMotion | undefined = motions.find(
        ({ name }): boolean => name === channel,
      );
      if (own === undefined) continue;
      const bone: string = side[row.lid];
      const last: number = angle(alone.get(own)!, bone);
      // The way of a channel begins where a channel of the other lid leaves this one, so
      // that one alone does not start it.
      const start: number = motions.reduce(
        (far: number, motion: HumanLidMotion): number => {
          if (!("lid" in motion) || motion.lid === row.lid) return far;
          const at: number = onTheWay(angle(alone.get(motion)!, bone), last);
          return Math.abs(at) > Math.abs(far) ? at : far;
        },
        0,
      );
      const poses: IHumanPlacedRig[] = [];
      const levels: number[] = [];
      const angles: number[] = [];
      for (const level of row.levels) {
        const pose: IHumanPlacedRig = keyPose(own, level);
        const at: number = angle(pose, bone);
        if ((at - (angles.at(-1) ?? start)) * last <= 0) continue;
        poses.push(pose);
        levels.push(level);
        angles.push(at);
      }
      for (let n: number = 0; n < poses.length; ++n) {
        store(
          `${bone}_${angles[n]! > 0 ? "plus" : "minus"}_${n + 1}`,
          poses[n]!,
          [turned(bone, "flexion", hat(angles, n, start))],
          [channel],
          levels[n]!,
        );
      }
    }

    // Half and full gaze keys, reading the helper clamp and all earlier
    // correctives from the same placed pose as playback.
    for (const motion of motions) {
      if (!("axis" in motion)) continue;
      const angles: number[] = HUMAN_LID_KEYS.gaze.map(
        (share: number): number => share * motion.angle,
      );
      HUMAN_LID_KEYS.gaze.forEach((share: number, n: number): void => {
        store(
          `${side.eye}_${motion.axis}_${motion.angle > 0 ? "plus" : "minus"}_${n + 1}`,
          keyPose(motion, share),
          [turned(side.eye, motion.axis, hat(angles, n))],
        );
      });
    }

    /**
     * How far one motion of a group is at work. A gaze is read from the eye. A channel is
     * read from its lid, beyond where the other motions leave that lid, so a lid that
     * all lower counts as closed where it closes. Where the others pull the lid
     * back, its angle does not tell them apart, and the channel's weight does.
     */
    function work(
      motion: HumanLidMotion,
      others: readonly HumanLidMotion[],
      placed: IHumanPlacedRig,
    ): IAutoMovieShapeWeight.IFactor {
      if ("axis" in motion)
        return turned(side.eye, motion.axis, hat([motion.angle], 0));
      const bone: string = side[motion.lid];
      const end: number = angle(placed, bone);
      const from: number = others.length === 1
        ? angle(alone.get(others[0]!)!, bone)
        : kept.get(nameHumanLidGroup(others))![motion.lid];
      const start: number = onTheWay(from, end);
      return Math.abs(end) > Math.abs(start)
        ? turned(bone, "flexion", hat([end], 0, start))
        : weighHumanExpression(motion.name);
    }
    // The sum of several keys would rotate the lining off the cornea. The channels come
    // first: a gaze can move a lid as far as a channel does, which weighs the groups of
    // that channel too, and a later key subtracts them.
    for (const group of listHumanLidGroups(motions)) {
      const without = (motion: HumanLidMotion): readonly HumanLidMotion[] => group.filter(
        (one): boolean => one !== motion,
      );
      // Motions that add up in a smaller group are taken to add up in this one.
      if (
        group.length > 2 &&
        !group.every((motion): boolean => kept.has(nameHumanLidGroup(without(motion))))
      )
        continue;
      const placed: IHumanPlacedRig = together(group);
      const factors: IAutoMovieShapeWeight.IFactor[] = group.map((motion) =>
        work(motion, without(motion), placed),
      );
      if (
        factors.some(({ coordinate: { of, axis } }): boolean => axis === undefined && !expressions.has(of))
      )
        continue;
      const closing: IHumanPlacedRig | undefined = group
        .flatMap((motion: HumanLidMotion): IHumanPlacedRig[] => "lid" in motion ? [alone.get(motion)!] : [])
        .find(shutBy);
      const name: string = nameHumanLidGroup(group);
      const needed: boolean = store(
        name,
        placed,
        factors,
        group.flatMap((motion: HumanLidMotion): string[] =>
          "lid" in motion ? [motion.name] : [],
        ),
        1,
        closing === undefined || shutBy(placed) ? placed : closing,
        accuracy,
      );
      // A closing example may borrow another pose's surface. The driver
      // still measures where this group's own joints actually stopped.
      if (needed) kept.set(name, {
        upper: angle(placed, side.upper),
        lower: angle(placed, side.lower),
      });
    }
    // A carried vertex may have registered only for its normal. The
    // three membership arrays were written only for the eye itself.
    for (const v of side.vertices) {
      const row = rowOf(v);
      shareSlot[row] = -1;
      nearMask[row] = 0;
      faceWeight[row] = 1;
    }
    slots?.fill(-1);
    sparse?.clear();
    used = 0;
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceUnits",
      subStage: "lidTargets",
      milliseconds: performance.now() - start,
      counts: {
        lidSides: rig.sides.length,
        directTargets,
        drivenTargets,
        reflectedTargets,
        twinSidesMatched,
        twinDirectMatched,
        surfaceProjects,
        surfaceExtends,
      },
    });
  }
  return targets;

  /** The final flexion of a lid, after what it follows and the stop where both meet. */
  function angle({ posed }: IHumanPlacedRig, bone: string): number {
    return poser.valueOf({ of: bone, axis: "flexion" })?.(posed) ?? 0;
  }
}

/** A factor that follows one joint angle. */
function turned(
  bone: string,
  axis: "flexion" | "twist",
  curve: IAutoMovieDrivenCurve,
): IAutoMovieShapeWeight.IFactor {
  return { coordinate: { of: bone, axis }, curve };
}

/** A key's curve: zero at its neighbours, one at it, the last key holding. */
function hat(
  angles: readonly number[],
  n: number,
  start: number = 0,
): IAutoMovieDrivenCurve {
  const before: number = n === 0 ? start : angles[n - 1]!;
  const points: IAutoMovieDrivenCurvePoint[] = [
    { source: before, output: 0 },
    { source: angles[n]!, output: 1 },
    ...(n + 1 < angles.length ? [{ source: angles[n + 1]!, output: 0 }] : []),
  ];
  points.sort(
    (a: IAutoMovieDrivenCurvePoint, b: IAutoMovieDrivenCurvePoint): number => a.source - b.source,
  );
  return { points };
}

/** The motion of a link from rest. */
function motionOf(
  rest: IAutoMovieResolvedBone,
  posed: IAutoMovieResolvedBone,
): IAutoMovieRigidTransform {
  return AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.bone(posed))(
    AutoMovieGeometryRigidTransform.inverse(
      AutoMovieGeometryRigidTransform.bone(rest),
    ),
  );
}

/** What one pose of an eye gave. */
interface ILidPose {
  /** Where the pose takes the globe with each joint, as the right side has it, metres. */
  marks: readonly number[];

  /** Its shape, or nothing where the lids lacked none. */
  target: IAutoMovieMeshMorphTarget | undefined;

  /** Vertices of the lids' edges that this pose was the first to leave inside the globe. */
  pierced: readonly number[];
}

/** How the lids' joints carry one vertex. */
interface ILidMotion {
  /** The posed place of a rest point. */
  place: (point: IAutoMovieVector3) => IAutoMovieVector3;

  /** A posed direction as it is at rest, in a record of its own. */
  back: (direction: IAutoMovieVector3) => IAutoMovieVector3;
}

function prepareMotion(frame: IAutoMovieRigidTransform): ILidMotion {
  return {
    place: AutoMovieGeometryRigidTransform.preparePoint(frame),
    back: AutoMovieGeometryRigidTransform.prepareLocalDirection(frame),
  };
}

/**
 * Whether two carried direct targets are reflections over the eye's local
 * support (vertices + 1-ring neighbours) in both positions and normals.
 * Unrelated remote vertices (e.g., lip-slit rows far from the orbit) cannot
 * affect driven lid keys and must not block right-eye reflection.
 */
function matchDirectOnSupport(
  other: IAutoMovieMeshMorphTarget,
  own: IAutoMovieMeshMorphTarget,
  partners: Int32Array,
  leastShift: number,
  otherSupport: ReadonlySet<number> | undefined,
  ownSupport: ReadonlySet<number> | undefined,
): boolean {
  if (otherSupport === undefined || ownSupport === undefined)
    return matchHumanShapes(other, own, partners, leastShift);
  const filter = (
    target: IAutoMovieMeshMorphTarget,
    support: ReadonlySet<number>,
  ): { indices: number[]; positions: number[]; normals: number[] | null } => {
    const indices: number[] = [];
    const positions: number[] = [];
    const normals: number[] | null = target.normals ? [] : null;
    const srcIdx = target.indices!;
    for (let row: number = 0; row < srcIdx.length; ++row) {
      const v: number = srcIdx[row]!;
      if (!support.has(v)) continue;
      indices.push(v);
      const off: number = 3 * row;
      positions.push(
        target.positions[off]!,
        target.positions[off + 1]!,
        target.positions[off + 2]!,
      );
      if (normals !== null)
        normals.push(
          target.normals![off]!,
          target.normals![off + 1]!,
          target.normals![off + 2]!,
        );
    }
    return { indices, positions, normals };
  };
  const a = filter(other, otherSupport);
  const b = filter(own, ownSupport);
  if (!matchHumanShapes(a, b, partners, leastShift)) return false;
  if (a.normals === null && b.normals === null) return true;
  if (a.normals === null || b.normals === null) return false;
  const rows: Map<number, number> = new Map();
  b.indices.forEach((v: number, row: number): void => {
    rows.set(v, row);
  });
  const normalTol: number = 1e-4;
  for (let row: number = 0; row < a.indices.length; ++row) {
    const across: number = partners[a.indices[row]!]!;
    const bRow: number | undefined = rows.get(across);
    const aOff: number = 3 * row;
    const bx: number = bRow === undefined ? 0 : b.normals[3 * bRow]!;
    const by: number = bRow === undefined ? 0 : b.normals[3 * bRow + 1]!;
    const bz: number = bRow === undefined ? 0 : -b.normals[3 * bRow + 2]!;
    if (
      Math.abs(a.normals[aOff]! - bx) > normalTol ||
      Math.abs(a.normals[aOff + 1]! - by) > normalTol ||
      Math.abs(a.normals[aOff + 2]! - bz) > normalTol
    )
      return false;
    if (bRow !== undefined) rows.delete(across);
  }
  for (const bRow of rows.values()) {
    const bOff: number = 3 * bRow;
    if (
      Math.abs(b.normals[bOff]!) > normalTol ||
      Math.abs(b.normals[bOff + 1]!) > normalTol ||
      Math.abs(b.normals[bOff + 2]!) > normalTol
    )
      return false;
  }
  return true;
}
