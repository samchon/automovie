import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieMorphTargetDriverFactor,
  AutoMovieVector3Tuple,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMorphTargetDriver,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_LEAST_SHIFT } from "../skin-rig/HUMAN_LEAST_SHIFT";
import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import { HUMAN_LID_OUTER } from "./HUMAN_LID_OUTER";
import type { HumanLidMotion } from "./HumanLidMotion";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import type { IHumanLidSurface } from "./IHumanLidSurface";
import type { IHumanLidTargetInput } from "./IHumanLidTargetInput";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { listHumanLidPairs } from "./listHumanLidPairs";
import { nameHumanLidPair } from "./nameHumanLidPair";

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
 * radial clearance fully within `INNER` and fades to its turned
 * place at `HUMAN_LID_OUTER`. Read the surface in the turned eye's frame.
 *
 * Pose space deformation keys that move (Lewis, Cordner and Fong 2000):
 * sample the channels of `listHumanLidKeyRows` at their own weights, with both
 * lids placed together, and each way of the gaze. Then sample every two motions
 * together (`listHumanLidPairs`) and keep the pairs whose sum misses the lids by
 * more than `HUMAN_LID_KEYS.tolerance`. A channel that closes the lids alone closes
 * them whatever else asks of them, so its pairs take its own lid angles where the
 * joints stop short of contact. Each key stores the residual shift by the inverse of
 * the skinning's linear part at its key, and a piecewise-linear driver of the helper's
 * or the eye's angle raises it from zero at the neighbouring keys to one at its own,
 * the last key holding.
 *
 * A carried target of a lid channel keeps the channel's name and only the face beyond
 * the lids: a vertex keeps its carried shift outside the bound port. On a point cloud,
 * the complement of radial conformity remains to be applied here.
 *
 * @param input The lids' rig, the rest skin and its weights, the skin's
 *   blend, the head's and eyes' rest, the skeleton's pose resolver and
 *   helpers' follow, the carried targets, the turns of the gaze and the target storer.
 * @returns Lid channels and their lid and gaze correctives.
 */
export function prepareHumanLidTargets(
  input: IHumanLidTargetInput,
): IAutoMovieMeshMorphTarget[] {
  const start: number = input.onSubStage === undefined ? 0 : performance.now();
  const {
    rig,
    positions,
    onSubStage,
  }: IHumanLidTargetInput = input;
  let directTargets: number = 0;
  let drivenTargets: number = 0;
  let surfaceProjects: number = 0;
  let surfaceExtends: number = 0;
  const vertexCount: number = positions.length / 3;
  const helpers: readonly IAutoMovieHelperBone[] = rig.helpers;
  const add: ReturnType<typeof Rig.prepareAddJointMotions> =
    Rig.prepareAddJointMotions(input.skeleton, rig.expressionJoints);
  const locals: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
    AutoMovieGeometrySkinning.prepareHelperLocals(helpers);
  const slotOf: Map<string, number> = new Map(
    input.palette.map(
      (j: string, i: number): [string, number] => [j, i],
    ),
  );
  const targets: IAutoMovieMeshMorphTarget[] = [];
  const shift: Float64Array = new Float64Array(3 * vertexCount);
  const priorPos: Float64Array = new Float64Array(3 * vertexCount);
  const priorNorm: Float64Array = new Float64Array(3 * vertexCount);
  const priorMark: Uint8Array = new Uint8Array(vertexCount);
  const priorTouched: Int32Array = new Int32Array(vertexCount);
  const shareSlot: Int32Array = new Int32Array(vertexCount).fill(-1);
  const nearMask: Uint8Array = new Uint8Array(vertexCount);
  const faceWeight: Float64Array = new Float64Array(vertexCount).fill(1);
  const still: ILidMotion = prepareMotion(STILL);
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

  for (let eye: number = 0; eye < rig.sides.length; ++eye) {
    const side: IHumanLidRig.ISide = rig.sides[eye]!;
    const pair: Float64Array = shares[eye]!;
    const [cx, cy, cz] = side.centre;
    const eyeRest: IAutoMovieResolvedBone = input.eyes.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === side.eye,
    )!;
    const suffix: string = side.eye === "leftEye" ? "Left" : "Right";

    // Only a vertex in the deforming band needs its clearance at every key.
    // Store near vertices in flat typed arrays and deduplicate unique
    // (upper, lower) helper weight pairs once per eye to avoid per-key Sets/Maps.
    const fade = (gap: number): number =>
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(INNER, HUMAN_LID_OUTER, gap);
    const nearVertsList: number[] = [];
    const nearGapList: number[] = [];
    const nearConformList: number[] = [];
    const nearRadialList: number[] = [];
    const shareUpperList: number[] = [];
    const shareLowerList: number[] = [];
    const shareToUniqueList: number[] = [];
    const uniqueUpperList: number[] = [];
    const uniqueLowerList: number[] = [];
    const pairIndex: Map<number, Map<number, number>> = new Map();
    side.vertices.forEach((v: number, i: number): void => {
      const gap: number = side.gaps[i]!;
      const conform: number = 1 - fade(gap);
      const bound: boolean = side.surface?.vertices.has(v) ?? false;
      if (conform > 0 || bound) {
        nearMask[v] = 1;
        nearVertsList.push(v);
        nearGapList.push(gap);
        nearConformList.push(conform);
        nearRadialList.push(bound ? 0 : 1);
      }
      const upperW: number = pair[2 * i]!;
      const lowerW: number = pair[2 * i + 1]!;
      if (upperW + lowerW > 0) {
        const sIdx: number = shareUpperList.length;
        shareSlot[v] = sIdx;
        shareUpperList.push(upperW);
        shareLowerList.push(lowerW);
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
        shareToUniqueList.push(uIdx);
      }
      faceWeight[v] = bound ? 0 : 1 - conform;
    });
    const nearCount: number = nearVertsList.length;
    const nearVerts: Int32Array = Int32Array.from(nearVertsList);
    const nearGap: Float64Array = Float64Array.from(nearGapList);
    const nearConform: Float64Array = Float64Array.from(nearConformList);
    const nearRadial: Uint8Array = Uint8Array.from(nearRadialList);
    const shareUpper: Float64Array = Float64Array.from(shareUpperList);
    const shareLower: Float64Array = Float64Array.from(shareLowerList);
    const shareToUnique: Int32Array = Int32Array.from(shareToUniqueList);
    const uniqueCount: number = uniqueUpperList.length;
    const uniqueUpper: Float64Array = Float64Array.from(uniqueUpperList);
    const uniqueLower: Float64Array = Float64Array.from(uniqueLowerList);
    const uniqueBlends: ILidMotion[] = new Array<ILidMotion>(uniqueCount);
    const wantedBlends: ILidMotion[] = new Array<ILidMotion>(uniqueCount);
    // Pre-allocate reusable per-eye sample objects and Map so `store()` avoids
    // reallocating thousands of `{ point, posed }` objects on every pose key.
    const samples: Map<number, IHumanLidSample> = new Map();
    const nearSamples: IHumanLidSample[] = new Array<IHumanLidSample>(
      nearCount,
    );
    for (let ni: number = 0; ni < nearCount; ++ni) {
      const v: number = nearVerts[ni]!;
      const sSlot: number = shareSlot[v]!;
      const entry: IHumanLidSample = {
        point: [0, 0, 0],
        upper: sSlot >= 0 ? shareUpper[sSlot]! : 0,
        lower: sSlot >= 0 ? shareLower[sSlot]! : 0,
        gap: nearGap[ni]!,
        conform: nearConform[ni]!,
        posed: [0, 0, 0],
      };
      nearSamples[ni] = entry;
      samples.set(v, entry);
    }
    const extraSampleVerts: number[] = [];
    const inSurfaceMask: Uint8Array = new Uint8Array(vertexCount);
    if (side.surface !== undefined) {
      for (const v of side.surface.vertices) inSurfaceMask[v] = 1;
    }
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
        const w: number = faceWeight[v]!;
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
    const upperIndex: number = helpers.findIndex(
      (helper: IAutoMovieHelperBone): boolean => helper.bone === side.upper,
    );
    const lowerIndex: number = helpers.findIndex(
      (helper: IAutoMovieHelperBone): boolean => helper.bone === side.lower,
    );
    const driven: IAutoMovieMeshMorphTarget[] = [];
    const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights>[] = [];
    const expressions: Map<string, IAutoMovieMeshMorphTarget> = new Map();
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
    function store(
      name: string,
      placed: IAutoMoviePose,
      driver: IAutoMovieMorphTargetDriver,
      channels: readonly string[] = [],
      level: number = 1,
      wanted: IAutoMoviePose = placed,
      tolerance: number = 0,
    ): void {
      const eyePosed: IAutoMovieResolvedBone = input.resolve(placed).find(
        (b: IAutoMovieResolvedBone): boolean => b.bone === side.eye,
      )!;
      const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        eyeRest.worldRotation,
        AutoMovieGeometryQuaternion.inverse(eyePosed.worldRotation),
      );
      const intoEye = (x: number, y: number, z: number): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(inverse, { x, y, z });
      let radius: IHumanGlobeRadius;
      if (inverse.x === 0 && inverse.y === 0 && inverse.z === 0 && inverse.w === 1) {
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
      const turn = (pose: IAutoMoviePose, blends: ILidMotion[]): void => {
        const posedLocals: ReturnType<typeof locals> = locals(pose);
        const motions: IAutoMovieRigidTransform[] = [
          STILL,
          motionOf(input.head, eyeRest, posedLocals[upperIndex]!),
          motionOf(input.head, eyeRest, posedLocals[lowerIndex]!),
        ];
        for (let u: number = 0; u < uniqueCount; ++u) {
          const upper: number = uniqueUpper[u]!;
          const lower: number = uniqueLower[u]!;
          blends[u] = prepareMotion(
            AutoMovieGeometryRigidTransform.blend(motions, [1 - upper - lower, upper, lower]),
          );
        }
      };
      turn(placed, uniqueBlends);
      // The lids take their shape where `wanted` turns them. The placed joints
      // carry the shift there.
      const shaped: ILidMotion[] = wanted === placed ? uniqueBlends : wantedBlends;
      if (shaped === wantedBlends) turn(wanted, wantedBlends);
      function blendAt(
        v: number,
        blends: ILidMotion[] = uniqueBlends,
      ): ILidMotion {
        const slot: number = shareSlot[v]!;
        return slot >= 0 ? blends[shareToUnique[slot]!]! : still;
      }

      // For each pose-space example subtract the targets already active at
      // that example, including both lid helpers for gaze and combinations.
      let priorCount: number = 0;
      for (let i: number = 0; i < driven.length; ++i) {
        const weight: number = read[i]!(placed, (name: string): number =>
          channels.includes(name) ? level : 0,
        )[0]!;
        if (weight === 0) continue;
        const target: IAutoMovieMeshMorphTarget = driven[i]!;
        const tIdx: readonly number[] | Uint32Array = target.indices!;
        const tPos: readonly number[] | Float32Array = target.positions;
        const tNorm: readonly number[] | Float32Array = target.normals!;
        for (let row: number = 0; row < tIdx.length; ++row) {
          const v: number = tIdx[row]!;
          if (priorMark[v] === 0) {
            priorMark[v] = 1;
            priorTouched[priorCount++] = v;
          }
          const vOff: number = 3 * v;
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
        const rest: IAutoMovieVector3 = restOf(v);
        const posed: IAutoMovieVector3 = blendAt(v, shaped).place(rest);
        let sx: number = posed.x - cx;
        let sy: number = posed.y - cy;
        let sz: number = posed.z - cz;
        const gap: number = nearGap[ni]!;
        const c: number = nearConform[ni]!;
        if (nearRadial[ni] === 1) {
          const r: number = Math.hypot(sx, sy, sz);
          const scale: number = 1 + (c * (radius(sx, sy, sz) + gap - r)) / r;
          sx *= scale;
          sy *= scale;
          sz *= scale;
        }
        const entry: IHumanLidSample = nearSamples[ni]!;
        entry.point[0] = sx;
        entry.point[1] = sy;
        entry.point[2] = sz;
        const placedAt: IAutoMovieVector3 = blendAt(v).place(rest);
        entry.posed[0] = placedAt.x;
        entry.posed[1] = placedAt.y;
        entry.posed[2] = placedAt.z;
      }
      extraSampleVerts.length = 0;
      // Lids that take their shape elsewhere than their joints stand take it whole.
      if (shaped === wantedBlends)
        for (const v of side.vertices) {
          if (shareSlot[v]! < 0 || nearMask[v] === 1) continue;
          const rest: IAutoMovieVector3 = restOf(v);
          const posed: IAutoMovieVector3 = blendAt(v, shaped).place(rest);
          const origin: IAutoMovieVector3 = blendAt(v).place(rest);
          const sSlot: number = shareSlot[v]!;
          extraSampleVerts.push(v);
          samples.set(v, {
            point: [posed.x - cx, posed.y - cy, posed.z - cz],
            upper: shareUpper[sSlot]!,
            lower: shareLower[sSlot]!,
            gap: Infinity,
            conform: 0,
            posed: [origin.x, origin.y, origin.z],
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
        const [x, y, z]: AutoMovieVector3Tuple = sample.point;
        const [px, py, pz]: AutoMovieVector3Tuple = sample.posed;
        const back: IAutoMovieVector3 = blendAt(v).back({
          x: cx + x - px,
          y: cy + y - py,
          z: cz + z - pz,
        });
        if (priorMark[v] === 1) {
          const vOff: number = 3 * v;
          back.x -= priorPos[vOff]!;
          back.y -= priorPos[vOff + 1]!;
          back.z -= priorPos[vOff + 2]!;
        }
        // Only vertices inside `surface.vertices` had `direct` incorporated by
        // `surface.project`. Outside it, subtracting `direct` would cancel the
        // direct channel beyond the orbital rim.
        if (hasDirect && inSurfaceMask[v] === 1) {
          const directShift: AutoMovieVector3Tuple | undefined =
            direct.get(v)?.position;
          if (directShift !== undefined) {
            back.x -= directShift[0];
            back.y -= directShift[1];
            back.z -= directShift[2];
          }
        }
        // Keep both sides of the projected margin to a nanometre. The
        // carried face outside the band uses MPFB2's sparse cutoff.
        const far: number = Math.hypot(back.x, back.y, back.z);
        greatest = Math.max(greatest, far);
        if (
          far <=
          (sample.conform === 1 || inSurfaceMask[v] === 1 ? 1e-9 : HUMAN_LEAST_SHIFT)
        )
          continue;
        const vOff: number = 3 * v;
        shift[vOff] = back.x;
        shift[vOff + 1] = back.y;
        shift[vOff + 2] = back.z;
        moved.push(v);
      }
      for (let ei: number = 0; ei < extraSampleVerts.length; ++ei)
        samples.delete(extraSampleVerts[ei]!);
      if (moved.length === 0 || greatest <= tolerance) {
        for (const v of moved) shift.fill(0, 3 * v, 3 * v + 3);
        for (let i: number = 0; i < priorCount; ++i) {
          const v: number = priorTouched[i]!;
          priorMark[v] = 0;
          const vOff: number = 3 * v;
          priorPos[vOff] = 0;
          priorPos[vOff + 1] = 0;
          priorPos[vOff + 2] = 0;
          priorNorm[vOff] = 0;
          priorNorm[vOff + 1] = 0;
          priorNorm[vOff + 2] = 0;
        }
        return;
      }
      moved.sort((a: number, b: number): number => a - b);
      const stored: ReturnType<typeof input.shape> = input.shape(shift, moved, {
        at: (v: number, out: number[]): void => {
          const vOff: number = 3 * v;
          const faceShiftPos: AutoMovieVector3Tuple | undefined = hasDirect
            ? direct.get(v)?.position
            : undefined;
          const rest: IAutoMovieVector3 = restOf(v);
          rest.x += shift[vOff]! + priorPos[vOff]! + (faceShiftPos?.[0] ?? 0);
          rest.y += shift[vOff + 1]! + priorPos[vOff + 1]! + (faceShiftPos?.[1] ?? 0);
          rest.z += shift[vOff + 2]! + priorPos[vOff + 2]! + (faceShiftPos?.[2] ?? 0);
          write(blendAt(v).place(rest), out);
        },
        back: (v: number, normal: readonly number[], out: number[]): void =>
          write(blendAt(v).back({ x: normal[0]!, y: normal[1]!, z: normal[2]! }), out),
      });
      const storedIndices: readonly number[] = stored.indices;
      const storedNormals: number[] = stored.normals;
      for (let row: number = 0; row < storedIndices.length; ++row) {
        const v: number = storedIndices[row]!;
        const vOff: number = 3 * v;
        const rOff: number = 3 * row;
        const faceNorm: AutoMovieVector3Tuple | undefined = hasDirect
          ? direct.get(v)?.normal
          : undefined;
        storedNormals[rOff] =
          storedNormals[rOff]! - (priorNorm[vOff]! + (faceNorm?.[0] ?? 0));
        storedNormals[rOff + 1] =
          storedNormals[rOff + 1]! -
          (priorNorm[vOff + 1]! + (faceNorm?.[1] ?? 0));
        storedNormals[rOff + 2] =
          storedNormals[rOff + 2]! -
          (priorNorm[vOff + 2]! + (faceNorm?.[2] ?? 0));
      }
      for (let i: number = 0; i < priorCount; ++i) {
        const v: number = priorTouched[i]!;
        priorMark[v] = 0;
        const vOff: number = 3 * v;
        priorPos[vOff] = 0;
        priorPos[vOff + 1] = 0;
        priorPos[vOff + 2] = 0;
        priorNorm[vOff] = 0;
        priorNorm[vOff + 1] = 0;
        priorNorm[vOff + 2] = 0;
      }
      const target: IAutoMovieMeshMorphTarget = { name, ...stored, driver };
      for (let k: number = 0; k < moved.length; ++k) {
        const vOff: number = 3 * moved[k]!;
        shift[vOff] = 0;
        shift[vOff + 1] = 0;
        shift[vOff + 2] = 0;
      }
      targets.push(target);
      driven.push(target);
      if (onSubStage !== undefined) ++drivenTargets;
      read.push(AutoMovieGeometrySkinning.prepareMorphTargetWeights([target]));
    }

    // The lid channels, the cheek's raise among them, keep the face beyond
    // the lids and extend harmonically across the orbital skin patch (zero on
    // the lids' edges, C¹ smooth at the outer rim) so cheekSquint and blink never
    // form a step cliff or diagonal hatching seam along the orbital boundary.
    for (const channel of Object.keys(HUMAN_LID_LAW.channels)) {
      const name: string = `${channel}${suffix}`;
      const field: Map<number, AutoMovieVector3Tuple> = carried(name);
      if (surface !== undefined && field.size !== 0) {
        if (onSubStage !== undefined) ++surfaceExtends;
        for (const [v, delta] of surface.extend(field)) {
          if (Math.hypot(delta[0], delta[1], delta[2]) > HUMAN_LEAST_SHIFT)
            field.set(v, delta);
        }
      }
      const moved: number[] = [];
      for (const [v, [sx, sy, sz]] of field) {
        if (Math.hypot(sx, sy, sz) <= HUMAN_LEAST_SHIFT) continue;
        shift[3 * v] = sx;
        shift[3 * v + 1] = sy;
        shift[3 * v + 2] = sz;
        moved.push(v);
      }
      if (moved.length !== 0) {
        const target: IAutoMovieMeshMorphTarget = {
          name,
          ...input.shape(shift, moved),
        };
        expressions.set(name, target);
        targets.push(target);
        if (onSubStage !== undefined) ++directTargets;
      }
      for (let k: number = 0; k < moved.length; ++k) {
        const vOff: number = 3 * moved[k]!;
        shift[vOff] = 0;
        shift[vOff + 1] = 0;
        shift[vOff + 2] = 0;
      }
    }

    // Each expression key uses both lid rows at the actual channel
    // weight. A lower lid closing in a blink has no squint translation.
    function poseAt(
      channels: readonly string[],
      scale: number,
      joints: IAutoMovieJointPose[] = [],
    ): IAutoMoviePose {
      return input.follow(
        add(
          { skeleton: input.skeleton.id, root: null, joints },
          rig.expressionJoints.map((row: IAutoMovieExpressionJoint): number =>
            channels.includes(row.channel) ? scale : 0,
          ),
        ),
      );
    }
    const motions: readonly HumanLidMotion[] = listHumanLidMotions(side.eye, [
      ...rig.expressionJoints,
      ...input.gaze,
    ]);
    /** The lids and the eye under some motions at full strength. */
    function together(moving: readonly HumanLidMotion[], share: number = 1): IAutoMoviePose {
      const eyePose: IAutoMovieJointPose = { bone: side.eye, flexion: 0, abduction: null, twist: 0 };
      for (const motion of moving)
        if ("axis" in motion) eyePose[motion.axis] = share * motion.angle;
      return poseAt(
        moving.flatMap((motion: HumanLidMotion): string[] => "lid" in motion ? [motion.name] : []),
        share,
        moving.some((motion: HumanLidMotion): boolean => "axis" in motion) ? [eyePose] : [],
      );
    }
    const alone: ReadonlyMap<HumanLidMotion, IAutoMoviePose> = new Map(
      motions.map((motion: HumanLidMotion): [HumanLidMotion, IAutoMoviePose] => [motion, together([motion])]),
    );
    function shutBy(pose: IAutoMoviePose): boolean {
      return angle(pose, side.upper) - angle(pose, side.lower) >= side.contact - 1e-10;
    }
    /** Where a lid stands under one motion, if that lies on its way to an angle. */
    function onTheWay(motion: HumanLidMotion, bone: string, end: number): number {
      const at: number = angle(alone.get(motion)!, bone);
      return at * end > 0 ? at : 0;
    }

    for (const row of listHumanLidKeyRows()) {
      const channel: string = `${row.channel}${suffix}`;
      const own: HumanLidMotion | undefined = motions.find(({ name }): boolean => name === channel);
      if (own === undefined) continue;
      const bone: string = side[row.lid];
      const { levels }: typeof row = row;
      const poses: IAutoMoviePose[] = levels.map((level: number): IAutoMoviePose => together([own], level));
      const angles: number[] = poses.map((pose: IAutoMoviePose): number => angle(pose, bone));
      // The way of a channel begins where a channel of the other lid leaves this one, so
      // that one alone does not start it.
      const start: number = motions.reduce((far: number, motion: HumanLidMotion): number => {
        if (!("lid" in motion) || motion.lid === row.lid) return far;
        const at: number = onTheWay(motion, bone, angles.at(-1)!);
        return Math.abs(at) > Math.abs(far) ? at : far;
      }, 0);
      for (let n: number = 0; n < poses.length; ++n) {
        store(
          `${bone}_${angles[n]! > 0 ? "plus" : "minus"}_${n + 1}`,
          poses[n]!,
          { factors: [turned(bone, "flexion", hat(angles, n, start))] },
          [channel],
          levels[n]!,
        );
      }
    }

    // Half and full gaze keys, reading the helper clamp and all earlier
    // correctives from the same placed pose as playback.
    for (const motion of motions) {
      if (!("axis" in motion)) continue;
      const angles: number[] = HUMAN_LID_KEYS.gaze.map((share: number): number => share * motion.angle);
      HUMAN_LID_KEYS.gaze.forEach((share: number, n: number): void =>
        store(
          `${side.eye}_${motion.axis}_${motion.angle > 0 ? "plus" : "minus"}_${n + 1}`,
          together([motion], share),
          { factors: [turned(side.eye, motion.axis, hat(angles, n))] },
        ));
    }

    /**
     * How far one motion of a pair is at work. A gaze is read from the eye. A channel is
     * read from its lid, beyond where the other motion leaves that lid, so a lid that
     * both lower counts as closed where it closes. Where the other motion pulls the lid
     * back, its angle does not tell the two apart, and the channel's weight does.
     */
    function work(motion: HumanLidMotion, other: HumanLidMotion, placed: IAutoMoviePose): AutoMovieMorphTargetDriverFactor {
      if ("axis" in motion) return turned(side.eye, motion.axis, hat([motion.angle], 0));
      const bone: string = side[motion.lid];
      const end: number = angle(placed, bone);
      const start: number = onTheWay(other, bone, end);
      return Math.abs(end) > Math.abs(start)
        ? turned(bone, "flexion", hat([end], 0, start))
        : {
            type: "expression",
            target: motion.name,
            curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] },
          };
    }
    // The sum of two keys would rotate the lining off the cornea. The channels come
    // first: a gaze can move a lid as far as a channel does, which weighs the pairs of
    // that channel too, and a later key subtracts them.
    for (const pair of listHumanLidPairs(motions)) {
      const [a, b]: typeof pair = pair;
      const placed: IAutoMoviePose = together(pair);
      const factors: AutoMovieMorphTargetDriverFactor[] = [work(a, b, placed), work(b, a, placed)];
      if (factors.some((factor): boolean => factor.type === "expression" && !expressions.has(factor.target)))
        continue;
      const closing: IAutoMoviePose | undefined = pair
        .flatMap((motion: HumanLidMotion): IAutoMoviePose[] => "lid" in motion ? [alone.get(motion)!] : [])
        .find(shutBy);
      const lids = ({ bone }: IAutoMovieHelperPose): boolean => bone === side.upper || bone === side.lower;
      store(
        nameHumanLidPair(pair),
        placed,
        { factors },
        pair.flatMap((motion: HumanLidMotion): string[] => "lid" in motion ? [motion.name] : []),
        1,
        closing === undefined || shutBy(placed) ? placed : {
          ...placed,
          helpers: [
            ...(placed.helpers ?? []).filter((helper): boolean => !lids(helper)),
            ...(closing.helpers ?? []).filter(lids),
          ],
        },
        HUMAN_LID_KEYS.tolerance,
      );
    }
    // Reset per-side flat lookup buffers before processing the opposite eye.
    for (const v of side.vertices) {
      shareSlot[v] = -1;
      nearMask[v] = 0;
      faceWeight[v] = 1;
    }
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
        surfaceProjects,
        surfaceExtends,
      },
    });
  }
  return targets;
}

/** The final flexion of a helper after follow and the closure stop. */
function angle(pose: IAutoMoviePose, bone: string): number {
  const poses: readonly IAutoMovieHelperPose[] = pose.helpers ?? [];
  for (let i: number = poses.length - 1; i >= 0; --i)
    if (poses[i]!.bone === bone) return poses[i]!.flexion ?? 0;
  return 0;
}

/** A factor that follows one joint angle. */
function turned(
  bone: string,
  axis: "flexion" | "twist",
  curve: IAutoMovieDrivenCurve,
): AutoMovieMorphTargetDriverFactor {
  return { type: "joint", bone, axis, curve };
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

/** A helper's world motion from its rest frame to a posed local one under a still head. */
function motionOf(
  head: IAutoMovieResolvedBone,
  rest: IAutoMovieResolvedBone,
  { translation: position, rotation }: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  const frame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform
    .prepareCompose(AutoMovieGeometryRigidTransform.bone(head))({ position, rotation });
  return AutoMovieGeometryRigidTransform.prepareCompose(frame)(
    AutoMovieGeometryRigidTransform.inverse(AutoMovieGeometryRigidTransform.bone(rest)),
  );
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

function write({ x, y, z }: IAutoMovieVector3, out: number[]): void {
  out[0] = x;
  out[1] = y;
  out[2] = z;
}

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * ESTIMATE: the thickness of a lid over the globe, metres, within which a vertex
 * keeps its clearance off the globe fully. The brow and the cheek stand off
 * beyond `HUMAN_LID_OUTER`.
 */
const INNER: number = 0.002;
