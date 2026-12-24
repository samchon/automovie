import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieSkinJoint,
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
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import { humanEyelidPrepareSmoothstep } from "../head/eyelid/humanEyelidPrepareSmoothstep";
import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import { HUMAN_LID_OUTER } from "./HUMAN_LID_OUTER";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import type { IHumanLidSurface } from "./IHumanLidSurface";
import type { IHumanLidTargetInput } from "./IHumanLidTargetInput";
import { blendHumanSkinMotions } from "./blendHumanSkinMotions";

/**
 * The lids' and the gaze's skin targets: what the lid helpers' turn about the
 * globe leaves of the lids' motion, and what the lid channels and the gaze
 * move on the face beyond the lids.
 *
 * A lid vertex turned about the globe centre keeps its distance from it, but
 * the globe is no sphere: the cornea bulges past the sclera and the sulcus at
 * the limbus dips below it, so a lid turned over the cornea would enter it
 * and one turned off it would lift. The lids rest on the globe at a
 * clearance. A bound aperture carries the lining, shelf and surrounding
 * skin in globe coordinates. Outside this surface, a vertex follows its
 * radial clearance fully within `INNER` globe radii and fades to its turned
 * place at `HUMAN_LID_OUTER`. Read the surface in the turned eye's frame.
 *
 * Pose space deformation keys that move (Lewis, Cordner and Fong 2000):
 * sample blink, wide and squint at their own weights, with both lids
 * placed together. Sample each gaze axis by sign, then the pairs whose sum
 * leaves the lids ajar or crossed: the closed lid with each gaze, with a
 * widened eye and with a squint, and the lowered gaze with the inward one. A
 * blink closes the lids whatever else asks of them, so its pairs take the
 * blink's own lid angles where the joints stop short of contact. Each key
 * stores the residual
 * shift by the inverse of the skinning's linear part at its key, and a
 * piecewise-linear driver of the helper's or the eye's angle raises it from
 * zero at the neighbouring keys to one at its own, the last key holding. The
 * cheek's raise turns the lower lid as the squint does, so the squint's keys,
 * driven by the lower lid's angle, serve it too.
 *
 * MakeHuman's lid and gaze targets carried from HM08 move the lid band as
 * translations that cut through the globe, by millimetres at the blink, and
 * cross the margins, which bunches the closed lid.
 * The lids' motion is the helpers' and these keys' instead, and the carried
 * targets keep only the face beyond the lids: a vertex keeps its carried
 * shift outside the bound port. The face stage has already applied the
 * complement of lid coverage. On a point cloud, only the complement of
 * radial conformity remains to be applied here. A lid channel's
 * target keeps the channel's name; a gaze target's face goes into the eye's
 * keys, scaled by the key's share of the full turn, the model turning the eye
 * by gaze rather than the target.
 *
 * @param input The lids' rig, the rest skin and its weights, the skin's
 *   blend, the head's and eyes' rest, the skeleton's pose resolver and
 *   helpers' follow, the carried targets and the target storer.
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
    harmonicProfile,
  }: IHumanLidTargetInput = input;
  const baseSolves: number = harmonicProfile?.solves ?? 0;
  const baseIters: number = harmonicProfile?.iterations ?? 0;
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
  const slotOf: Map<AutoMovieSkinJoint, number> = new Map(
    input.palette.map(
      (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i],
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
  const still: ReturnType<typeof blendHumanSkinMotions> =
    blendHumanSkinMotions([], [], input.method);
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
    const equator: number = side.equator;
    const eyeRest: IAutoMovieResolvedBone = input.eyes.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === side.eye,
    )!;
    const suffix: string = side.eye === "leftEye" ? "Left" : "Right";

    // Only a vertex in the deforming band needs its clearance at every key.
    // Store near vertices in flat typed arrays and deduplicate unique
    // (upper, lower) helper weight pairs once per eye to avoid per-key Sets/Maps.
    const fade: (gap: number) => number =
      humanEyelidPrepareSmoothstep(INNER * equator, HUMAN_LID_OUTER * equator);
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
    type Blends = ReturnType<typeof blendHumanSkinMotions>[];
    const uniqueBlends: Blends = new Array<Blends[number]>(uniqueCount);
    const wantedBlends: Blends = new Array<Blends[number]>(uniqueCount);
    const pairScratch: [number, number] = [0, 0];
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
      faceShift: ReadonlyMap<number, AutoMovieVector3Tuple> | null = null,
      faceScale: number = 0,
      channels: readonly string[] = [],
      level: number = 1,
      wanted: IAutoMoviePose = placed,
    ): void {
      const eyePosed: IAutoMovieResolvedBone = input.resolve(placed).find(
        (b: IAutoMovieResolvedBone): boolean => b.bone === side.eye,
      )!;
      const inverse: IAutoMovieQuaternion = multiply(
        eyeRest.worldRotation,
        conjugate(eyePosed.worldRotation),
      );
      const iqx: number = inverse.x;
      const iqy: number = inverse.y;
      const iqz: number = inverse.z;
      const iqw: number = inverse.w;
      let radius: IHumanGlobeRadius;
      if (iqx === 0 && iqy === 0 && iqz === 0 && iqw === 1) {
        radius = side.radius;
      } else {
        radius = (x: number, y: number, z: number): number => {
          const tx: number = 2 * (iqy * z - iqz * y);
          const ty: number = 2 * (iqz * x - iqx * z);
          const tz: number = 2 * (iqx * y - iqy * x);
          return side.radius(
            x + iqw * tx + (iqy * tz - iqz * ty),
            y + iqw * ty + (iqz * tx - iqx * tz),
            z + iqw * tz + (iqx * ty - iqy * tx),
          );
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
              const tpx: number = 2 * (iqy * pz - iqz * py);
              const tpy: number = 2 * (iqz * px - iqx * pz);
              const tpz: number = 2 * (iqx * py - iqy * px);
              const tqx: number = 2 * (iqy * qz - iqz * qy);
              const tqy: number = 2 * (iqz * qx - iqx * qz);
              const tqz: number = 2 * (iqx * qy - iqy * qx);
              return baseBound.maxAlongSegment(
                px + iqw * tpx + (iqy * tpz - iqz * tpy),
                py + iqw * tpy + (iqz * tpx - iqx * tpz),
                pz + iqw * tpz + (iqx * tpy - iqy * tpx),
                qx + iqw * tqx + (iqy * tqz - iqz * tqy),
                qy + iqw * tqy + (iqz * tqx - iqx * tqz),
                qz + iqw * tqz + (iqx * tqy - iqy * tqx),
              );
            },
          };
          Object.assign(radius, { bound });
        }
      }
      const turn = (pose: IAutoMoviePose, blends: Blends): void => {
        const posedLocals: ReturnType<typeof locals> = locals(pose);
        const motions: IHumanRigidMotion[] = [
          motionOf(input.head, eyeRest, posedLocals[upperIndex]!),
          motionOf(input.head, eyeRest, posedLocals[lowerIndex]!),
        ];
        for (let u: number = 0; u < uniqueCount; ++u) {
          pairScratch[0] = uniqueUpper[u]!;
          pairScratch[1] = uniqueLower[u]!;
          blends[u] = blendHumanSkinMotions(motions, pairScratch, input.method);
        }
      };
      turn(placed, uniqueBlends);
      // The lids take their shape where `wanted` turns them. The placed joints
      // carry the shift there.
      const shaped: Blends = wanted === placed ? uniqueBlends : wantedBlends;
      if (shaped === wantedBlends) turn(wanted, wantedBlends);
      function blendAt(
        v: number,
        blends: Blends = uniqueBlends,
      ): Blends[number] {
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
      const rest: number[] = [0, 0, 0];
      const posed: number[] = [0, 0, 0];
      for (let ni: number = 0; ni < nearCount; ++ni) {
        const v: number = nearVerts[ni]!;
        const vOff: number = 3 * v;
        rest[0] = positions[vOff]!;
        rest[1] = positions[vOff + 1]!;
        rest[2] = positions[vOff + 2]!;
        blendAt(v, shaped).apply(rest, posed);
        let sx: number = posed[0]! - cx;
        let sy: number = posed[1]! - cy;
        let sz: number = posed[2]! - cz;
        const gap: number = nearGap[ni]!;
        const c: number = nearConform[ni]!;
        if (nearRadial[ni] === 1) {
          const r: number = Math.hypot(sx, sy, sz);
          const scale: number = 1 + (c * (radius(sx, sy, sz) + gap - r)) / r;
          sx *= scale;
          sy *= scale;
          sz *= scale;
        }
        if (faceShift !== null) {
          const delta: AutoMovieVector3Tuple | undefined = faceShift.get(v);
          if (delta !== undefined) {
            sx += faceScale * delta[0];
            sy += faceScale * delta[1];
            sz += faceScale * delta[2];
          }
        }
        const entry: IHumanLidSample = nearSamples[ni]!;
        entry.point[0] = sx;
        entry.point[1] = sy;
        entry.point[2] = sz;
        blendAt(v).apply(rest, entry.posed);
      }
      extraSampleVerts.length = 0;
      // Beyond the band the face follows its channel, and lids that take their
      // shape elsewhere than their joints stand take it whole.
      const beyond: Set<number> = new Set(faceShift?.keys() ?? []);
      if (shaped === wantedBlends)
        for (const v of side.vertices) if (shareSlot[v]! >= 0) beyond.add(v);
      if (beyond.size > 0) {
        for (const v of beyond) {
          if (nearMask[v] === 1) continue;
          const delta: AutoMovieVector3Tuple = faceShift?.get(v) ?? [0, 0, 0];
          const vOff: number = 3 * v;
          rest[0] = positions[vOff]!;
          rest[1] = positions[vOff + 1]!;
          rest[2] = positions[vOff + 2]!;
          blendAt(v, shaped).apply(rest, posed);
          const origin: [number, number, number] = [0, 0, 0];
          blendAt(v).apply(rest, origin);
          const sSlot: number = shareSlot[v]!;
          extraSampleVerts.push(v);
          samples.set(v, {
            point: [
              posed[0]! - cx + faceScale * delta[0],
              posed[1]! - cy + faceScale * delta[1],
              posed[2]! - cz + faceScale * delta[2],
            ],
            upper: sSlot >= 0 ? shareUpper[sSlot]! : 0,
            lower: sSlot >= 0 ? shareLower[sSlot]! : 0,
            gap: Infinity,
            conform: 0,
            posed: origin,
          });
        }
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
      const back: number[] = [0, 0, 0];
      const deltaIn: [number, number, number] = [0, 0, 0];
      const hasDirect: boolean = direct.size > 0;
      for (const [v, sample] of samples) {
        const [x, y, z]: AutoMovieVector3Tuple = sample.point;
        const [px, py, pz]: AutoMovieVector3Tuple = sample.posed;
        deltaIn[0] = cx + x - px;
        deltaIn[1] = cy + y - py;
        deltaIn[2] = cz + z - pz;
        blendAt(v).solve(deltaIn, back);
        if (priorMark[v] === 1) {
          const vOff: number = 3 * v;
          back[0] = back[0]! - priorPos[vOff]!;
          back[1] = back[1]! - priorPos[vOff + 1]!;
          back[2] = back[2]! - priorPos[vOff + 2]!;
        }
        // Only vertices inside `surface.vertices` had `direct` incorporated by
        // `surface.project`. Vertices outside `surface` only carry `faceShift`
        // in `sample.point`, so subtracting `direct` there would cancel the
        // direct channel (e.g. `eyeBlink` outside the orbital rim in `downBlink`).
        if (hasDirect && inSurfaceMask[v] === 1) {
          const directShift: AutoMovieVector3Tuple | undefined =
            direct.get(v)?.position;
          if (directShift !== undefined) {
            back[0] = back[0]! - directShift[0];
            back[1] = back[1]! - directShift[1];
            back[2] = back[2]! - directShift[2];
          }
        }
        // Keep both sides of the projected margin to a nanometre. The
        // carried face outside the band uses MPFB2's sparse cutoff.
        if (
          Math.hypot(back[0]!, back[1]!, back[2]!) <=
          (sample.conform === 1 || inSurfaceMask[v] === 1 ? 1e-9 : SIGNIFICANT_SHIFT)
        )
          continue;
        const vOff: number = 3 * v;
        shift[vOff] = back[0]!;
        shift[vOff + 1] = back[1]!;
        shift[vOff + 2] = back[2]!;
        moved.push(v);
      }
      for (let ei: number = 0; ei < extraSampleVerts.length; ++ei)
        samples.delete(extraSampleVerts[ei]!);
      if (moved.length === 0) {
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
          rest[0] =
            positions[vOff]! +
            shift[vOff]! +
            priorPos[vOff]! +
            (faceShiftPos?.[0] ?? 0);
          rest[1] =
            positions[vOff + 1]! +
            shift[vOff + 1]! +
            priorPos[vOff + 1]! +
            (faceShiftPos?.[1] ?? 0);
          rest[2] =
            positions[vOff + 2]! +
            shift[vOff + 2]! +
            priorPos[vOff + 2]! +
            (faceShiftPos?.[2] ?? 0);
          blendAt(v).apply(rest, out);
        },
        back: (v: number, normal: readonly number[], out: number[]): void =>
          blendAt(v).solve(normal, out),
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
    // the lid shelf, C¹ smooth at the outer rim) so cheekSquint and blink never
    // form a step cliff or diagonal hatching seam along the orbital boundary.
    for (const channel of ["eyeBlink", "eyeWide", "eyeSquint", "cheekSquint"]) {
      const name: string = `${channel}${suffix}`;
      const field: Map<number, AutoMovieVector3Tuple> = carried(name);
      if (surface !== undefined && field.size !== 0) {
        if (onSubStage !== undefined) ++surfaceExtends;
        for (const [v, delta] of surface.extend(field)) {
          if (Math.hypot(delta[0], delta[1], delta[2]) > SIGNIFICANT_SHIFT)
            field.set(v, delta);
        }
      }
      const moved: number[] = [];
      for (const [v, [sx, sy, sz]] of field) {
        if (Math.hypot(sx, sy, sz) <= SIGNIFICANT_SHIFT) continue;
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
    const blink: string = `eyeBlink${suffix}`;
    const squint: string = `eyeSquint${suffix}`;
    const blinkPose: IAutoMoviePose = poseAt([blink], 1);
    const squintPose: IAutoMoviePose = poseAt([squint], 1);
    // The lower lid's squint begins where a blink leaves that lid, so a blink alone
    // does not start it. A blink that turns the lid the other way leaves it at rest.
    const blinkLower: number = angle(blinkPose, side.lower);
    const squintStart: number = blinkLower * angle(squintPose, side.lower) > 0
      ? blinkLower
      : 0;
    for (const [channel, bone, levels, start] of [
      [blink, side.upper, HUMAN_LID_KEYS.blink, 0],
      [`eyeWide${suffix}`, side.upper, HUMAN_LID_KEYS.eye, 0],
      [squint, side.lower, HUMAN_LID_KEYS.eye, squintStart],
    ] as const) {
      const poses: IAutoMoviePose[] = levels.map(
        (level: number): IAutoMoviePose =>
          level === 1 && channel === blink
            ? blinkPose
            : level === 1 && channel === squint
              ? squintPose
              : poseAt([channel], level),
      );
      const angles: number[] = poses.map((pose: IAutoMoviePose): number =>
        angle(pose, bone),
      );
      for (let n: number = 0; n < poses.length; ++n) {
        store(
          `${bone}_${angles[n]! > 0 ? "plus" : "minus"}_${n + 1}`,
          poses[n]!,
          turned(bone, "flexion", hat(angles, n, start)),
          null,
          0,
          [channel],
          levels[n]!,
        );
      }
    }

    // Half and full gaze keys, reading the helper clamp and all earlier
    // correctives from the same placed pose as playback.
    const left: boolean = side.eye === "leftEye";
    const down: IAutoMovieJointPose = {
      bone: side.eye,
      flexion: HUMAN_EYE_TURN.down,
      abduction: null,
      twist: 0,
    };
    const downPose: IAutoMoviePose = poseAt([], 0, [down]);
    /** The lids that a blink closes, for a pose whose joints stop short. */
    function shut(pose: IAutoMoviePose): IAutoMoviePose {
      if (
        angle(pose, side.upper) - angle(pose, side.lower) >=
        side.contact - 1e-10
      )
        return pose;
      return {
        ...pose,
        // A widened eye cants its lids too, so the blink's whole turn replaces them.
        helpers: [
          ...(pose.helpers ?? []).filter(({ bone }): boolean => bone !== side.upper && bone !== side.lower),
          ...(blinkPose.helpers ?? []).filter(({ bone }): boolean => bone === side.upper || bone === side.lower),
        ],
      };
    }
    const gazes: {
      name: string;
      full: IAutoMovieJointPose;
      driver: IAutoMovieMorphTargetDriver;
      field: Map<number, AutoMovieVector3Tuple>;
      upper: number;
    }[] = [];
    for (const [axis, full, name] of [
      ["flexion", HUMAN_EYE_TURN.down, "Down"],
      ["flexion", -HUMAN_EYE_TURN.up, "Up"],
      ["twist", left ? HUMAN_EYE_TURN.outer : -HUMAN_EYE_TURN.outer, "Out"],
      ["twist", left ? -HUMAN_EYE_TURN.inner : HUMAN_EYE_TURN.inner, "In"],
    ] as const) {
      const field: Map<number, AutoMovieVector3Tuple> = carried(
        `eyeLook${name}${suffix}`,
      );
      const angles: number[] = HUMAN_LID_KEYS.eye.map(
        (k: number): number => full * k,
      );
      for (let n: number = 0; n < angles.length; ++n) {
        const turn: number = angles[n]!;
        const placed: IAutoMoviePose = name === "Down" && turn === full
          ? downPose
          : poseAt([], 0, [
              {
                bone: side.eye,
                flexion: axis === "flexion" ? turn : 0,
                abduction: null,
                twist: axis === "twist" ? turn : 0,
              },
            ]);
        store(
          `${side.eye}_${axis}_${full > 0 ? "plus" : "minus"}_${n + 1}`,
          placed,
          turned(side.eye, axis, hat(angles, n)),
          field,
          HUMAN_LID_KEYS.eye[n]!,
        );
        if (turn === full)
          gazes.push({
            name: name.toLowerCase(),
            full: placed.joints.find(({ bone }): boolean => bone === side.eye)!,
            driver: turned(side.eye, axis, hat([full], 0)),
            field,
            upper: angle(placed, side.upper),
          });
      }
    }

    // An upward gaze raises the lower lid beyond its blink, which weighs this
    // key too, so the gazes below come after it and subtract it.
    const tight: IAutoMoviePose = poseAt([blink, squint], 1);
    store(`${side.upper}_squintBlink`, tight, {
      factors: [
        ...turned(
          side.upper,
          "flexion",
          hat([angle(tight, side.upper)], 0, angle(squintPose, side.upper)),
        ).factors,
        ...turned(
          side.lower,
          "flexion",
          hat([angle(tight, side.lower)], 0, squintStart),
        ).factors,
      ],
    }, null, 0, [blink, squint]);

    // At a paired stop, summing the isolated keys would rotate the
    // lining off the cornea. Product drivers activate the joint residual
    // only beyond the motion of each channel in isolation. An upward gaze lifts
    // the lid, and at half of it the lid stands lower than at the whole, so a
    // blink counts from the lid at rest and not from the lifted one.
    for (const { name, full, driver, field, upper } of gazes) {
      const placed: IAutoMoviePose = poseAt([blink], 1, [full]);
      store(
        `${side.eye}_${name}Blink`,
        placed,
        {
          factors: [
            ...driver.factors,
            ...turned(
              side.upper,
              "flexion",
              hat([angle(placed, side.upper)], 0, Math.max(0, upper)),
            ).factors,
          ],
        },
        field,
        1,
        [blink],
        1,
        shut(placed),
      );
    }
    const lowered: (typeof gazes)[number] = gazes.find(
      ({ name }): boolean => name === "down",
    )!;
    const inward: (typeof gazes)[number] = gazes.find(
      ({ name }): boolean => name === "in",
    )!;
    const diagonal: Map<number, AutoMovieVector3Tuple> = new Map(lowered.field);
    for (const [v, [x, y, z]] of inward.field) {
      const [a, b, c]: AutoMovieVector3Tuple = diagonal.get(v) ?? [0, 0, 0];
      diagonal.set(v, [a + x, b + y, c + z]);
    }
    store(
      `${side.eye}_downIn`,
      poseAt([], 0, [{ ...lowered.full, twist: inward.full.twist }]),
      { factors: [...lowered.driver.factors, ...inward.driver.factors] },
      diagonal,
      1,
    );
    const wide: string = `eyeWide${suffix}`;
    if (expressions.has(blink) && expressions.has(wide)) {
      const both: IAutoMoviePose = poseAt([blink, wide], 1);
      const own: IAutoMovieDrivenCurve = {
        points: [
          { source: 0, output: 0 },
          { source: 1, output: 1 },
        ],
      };
      store(
        `${side.upper}_wideBlink`,
        both,
        {
          factors: [
            { type: "expression", target: blink, curve: own },
            { type: "expression", target: wide, curve: own },
          ],
        },
        null,
        0,
        [blink, wide],
        1,
        shut(both),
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
        harmonicSolves: (harmonicProfile?.solves ?? 0) - baseSolves,
        harmonicCgIterations: (harmonicProfile?.iterations ?? 0) - baseIters,
      },
    });
  }
  return targets;
}

/** The final flexion of a helper after follow and the closure stop. */
function angle(pose: IAutoMoviePose, bone: AutoMovieSkinJoint): number {
  const poses: readonly IAutoMovieHelperPose[] = pose.helpers ?? [];
  for (let i: number = poses.length - 1; i >= 0; --i)
    if (poses[i]!.bone === bone) return poses[i]!.flexion ?? 0;
  return 0;
}

/** A driver that follows one joint angle. */
function turned(
  bone: AutoMovieSkinJoint,
  axis: "flexion" | "twist",
  curve: IAutoMovieDrivenCurve,
): IAutoMovieMorphTargetDriver {
  return { factors: [{ type: "joint", bone, axis, curve }] };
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

/** A helper's world motion from its rest local frame to a posed one under a still head. */
function motionOf(
  head: IAutoMovieResolvedBone,
  rest: IAutoMovieResolvedBone,
  posed: IAutoMovieTransform,
): IHumanRigidMotion {
  function place(local: IAutoMovieTransform): AutoMovieVector3Tuple {
    const offset: AutoMovieVector3Tuple = [0, 0, 0];
    rotate(
      head.worldRotation,
      [local.translation.x, local.translation.y, local.translation.z],
      offset,
    );
    return [
      head.worldPosition.x + offset[0],
      head.worldPosition.y + offset[1],
      head.worldPosition.z + offset[2],
    ];
  }
  const from: AutoMovieVector3Tuple = [
    rest.worldPosition.x,
    rest.worldPosition.y,
    rest.worldPosition.z,
  ];
  const to: AutoMovieVector3Tuple = place(posed);
  const turn: IAutoMovieQuaternion = multiply(
    multiply(head.worldRotation, posed.rotation),
    conjugate(rest.worldRotation),
  );
  const turned: number[] = [0, 0, 0];
  rotate(turn, from, turned);
  return {
    rotation: [turn.x, turn.y, turn.z, turn.w],
    translation: [to[0] - turned[0]!, to[1] - turned[1]!, to[2] - turned[2]!],
  };
}

/** Turn a vector by a unit quaternion into `out`. */
function rotate(
  q: IAutoMovieQuaternion,
  p: readonly number[],
  out: number[],
): void {
  const tx: number = 2 * (q.y * p[2]! - q.z * p[1]!);
  const ty: number = 2 * (q.z * p[0]! - q.x * p[2]!);
  const tz: number = 2 * (q.x * p[1]! - q.y * p[0]!);
  out[0] = p[0]! + q.w * tx + (q.y * tz - q.z * ty);
  out[1] = p[1]! + q.w * ty + (q.z * tx - q.x * tz);
  out[2] = p[2]! + q.w * tz + (q.x * ty - q.y * tx);
}

function multiply(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

/**
 * Own: the lid's thickness over the globe, in globe radii, within which a
 * vertex keeps its clearance off the globe fully (2.5 mm on an adult globe),
 * and beyond which none (5 mm), where the brow and cheek stand off.
 */
const INNER: number = 1 / 6;

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT: number = 1e-5;
