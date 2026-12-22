import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  AutoMovieViseme,
  IAutoMovieAngleRange,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHelperSlide,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanTongueMotion,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "./HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IHumanVisemeTongue } from "./IHumanVisemeTongue";
import type { IHumanVisemeTongueContact } from "./IHumanVisemeTongueContact";
import { humanVisemeTongueLandmarks } from "./humanVisemeTongueLandmarks";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Solve the tongue's pose under each viseme that closes the tongue on the
 * mouth's roof (`HUMAN_VISEME_TONGUE_CONTACTS`), with the viseme's jaw.
 *
 * The contact's place stands on the midline in the head, which the jaw does
 * not move: the upper incisors' edge, the alveolar ridge, or the palate's
 * lining, the cavity's sections' tops read linearly by forward place, midway
 * between the ridge and the vault or over the molars. The tongue's point is
 * its tip or its dorsum's top at the molars' section, skinned as the tongue
 * is: its weights (`IHumanTongueRig.weigh`), the viseme's slide of the lower
 * mouth parts added before the skinning, the jaw turned by the viseme and
 * the helpers moved by the pose (`humanTonguePosePrepare`) and stopped at the
 * floor of the mouth (`IHumanTongueRig.floor`), as a placed pose is.
 *
 * The pose is the least effort that brings the point onto the place:
 * Levenberg-Marquardt on the point's miss in the midsagittal plane plus a
 * small multiple of the fields, each field held in `[-1, 1]` (Own). The tip
 * moves by `protrusion`, `height`, `tipElevation` and `curl`, the dorsum by
 * `height` and `protrusion`; the sided fields stay 0, so the pose is
 * symmetric.
 *
 * Reference: D. W. Marquardt, "An algorithm for least-squares estimation of
 * nonlinear parameters", J. SIAM 11(2), 1963, doi:10.1137/0111030.
 *
 * @param input The tongue's rig and rest, the mouth, the jaw bone's rest
 *   world frame (metres) and each viseme's jaw motion
 *   (`deriveHumanVisemeJaws`).
 * @returns Each contact viseme's pose and where its point reaches, in Meta's
 *   order.
 */
export function solveHumanVisemeTongues(input: {
  rig: IHumanTongueRig;
  tongue: IAutoMovieHumanTongueRest;
  mouth: Pick<IAutoMovieHumanOralAnatomy, "edge" | "ridge" | "palate" | "cavity">;
  jaw: { position: readonly number[]; rotation: AutoMovieQuaternionTuple };
  jaws: readonly IHumanJawRig.IMotion[];
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number };
}): IHumanVisemeTongue[] {
  const { rig, tongue, mouth, counts }: typeof input = input;
  const locals: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
    AutoMovieGeometrySkinning.prepareHelperLocals(rig.helpers);

  // Pre-compile helper hierarchy, bounds and tongue motion terms into flat
  // typed arrays so summing the fields allocates no Map, Set or tuple across
  // all ~9,300 Levenberg-Marquardt evaluations while matching
  // `humanTonguePosePrepare` bit-for-bit. The floor then stops the sum.
  const helperCount: number = rig.helpers.length;
  const frameCount: number = helperCount + 1;
  const frameIndexOf: Map<AutoMovieSkinJoint, number> = new Map([["jaw", 0]]);
  const parentFrameIdx: Int32Array = new Int32Array(helperCount);
  const flexHasRange: Uint8Array = new Uint8Array(helperCount);
  const flexMin: Float64Array = new Float64Array(helperCount);
  const flexMax: Float64Array = new Float64Array(helperCount);
  const abdHasRange: Uint8Array = new Uint8Array(helperCount);
  const abdMin: Float64Array = new Float64Array(helperCount);
  const abdMax: Float64Array = new Float64Array(helperCount);
  const twistHasRange: Uint8Array = new Uint8Array(helperCount);
  const twistMin: Float64Array = new Float64Array(helperCount);
  const twistMax: Float64Array = new Float64Array(helperCount);
  const slideHasRange: Uint8Array = new Uint8Array(helperCount);
  const slideMinX: Float64Array = new Float64Array(helperCount);
  const slideMaxX: Float64Array = new Float64Array(helperCount);
  const slideMinY: Float64Array = new Float64Array(helperCount);
  const slideMaxY: Float64Array = new Float64Array(helperCount);
  const slideMinZ: Float64Array = new Float64Array(helperCount);
  const slideMaxZ: Float64Array = new Float64Array(helperCount);

  interface IMutableHelperPose {
    bone: IAutoMovieHelperPose["bone"];
    flexion: number | null;
    abduction: number | null;
    twist: number | null;
    translation: IAutoMovieVector3 | null;
  }
  const reusableHelperPoses: IMutableHelperPose[] = new Array<IMutableHelperPose>(
    helperCount,
  );
  const reusableSlideVecs: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    helperCount,
  );

  for (let i: number = 0; i < helperCount; ++i) {
    const helper: IAutoMovieHelperBone = rig.helpers[i]!;
    frameIndexOf.set(helper.bone, i + 1);
    parentFrameIdx[i] = frameIndexOf.get(helper.parent)!;
    const fRange: IAutoMovieAngleRange | null = helper.constraint.flexion;
    if (fRange !== null) {
      flexHasRange[i] = 1;
      flexMin[i] = fRange.min;
      flexMax[i] = fRange.max;
    }
    const aRange: IAutoMovieAngleRange | null = helper.constraint.abduction;
    if (aRange !== null) {
      abdHasRange[i] = 1;
      abdMin[i] = aRange.min;
      abdMax[i] = aRange.max;
    }
    const tRange: IAutoMovieAngleRange | null = helper.constraint.twist;
    if (tRange !== null) {
      twistHasRange[i] = 1;
      twistMin[i] = tRange.min;
      twistMax[i] = tRange.max;
    }
    const sRange: IAutoMovieHelperSlide | null = helper.slide ?? null;
    if (sRange !== null) {
      slideHasRange[i] = 1;
      slideMinX[i] = sRange.min.x;
      slideMaxX[i] = sRange.max.x;
      slideMinY[i] = sRange.min.y;
      slideMaxY[i] = sRange.max.y;
      slideMinZ[i] = sRange.min.z;
      slideMaxZ[i] = sRange.max.z;
    }
    reusableSlideVecs[i] = { x: 0, y: 0, z: 0 };
    reusableHelperPoses[i] = {
      bone: helper.bone,
      flexion: null,
      abduction: null,
      twist: null,
      translation: null,
    };
  }

  const fieldIdOf: Map<keyof IAutoMovieHumanTonguePose, number> = new Map();
  let fieldTotal: number = 0;
  function getFieldId(field: keyof IAutoMovieHumanTonguePose): number {
    const existing: number | undefined = fieldIdOf.get(field);
    if (existing !== undefined) return existing;
    const id: number = fieldTotal++;
    fieldIdOf.set(field, id);
    return id;
  }
  const compiledMotionHelper: Int32Array = new Int32Array(rig.motions.length);
  const compiledMotionField: Int32Array = new Int32Array(rig.motions.length);
  const compiledMotionDir: Int8Array = new Int8Array(rig.motions.length);
  const compiledMotionFlex: Float64Array = new Float64Array(rig.motions.length);
  const compiledMotionAbd: Float64Array = new Float64Array(rig.motions.length);
  const compiledMotionTwist: Float64Array = new Float64Array(
    rig.motions.length,
  );
  const compiledMotionTx: Float64Array = new Float64Array(rig.motions.length);
  const compiledMotionTy: Float64Array = new Float64Array(rig.motions.length);
  const compiledMotionTz: Float64Array = new Float64Array(rig.motions.length);
  let compiledMotionCount: number = 0;
  for (let m: number = 0; m < rig.motions.length; ++m) {
    const motion: IAutoMovieHumanTongueMotion = rig.motions[m]!;
    const fIdx: number | undefined = frameIndexOf.get(motion.joint);
    if (fIdx === undefined || fIdx === 0) continue;
    const dst: number = compiledMotionCount++;
    compiledMotionHelper[dst] = fIdx - 1;
    compiledMotionField[dst] = getFieldId(motion.field);
    compiledMotionDir[dst] = motion.direction;
    compiledMotionFlex[dst] = motion.flexion;
    compiledMotionAbd[dst] = motion.abduction;
    compiledMotionTwist[dst] = motion.twist;
    if (motion.translation !== undefined && motion.translation !== null) {
      compiledMotionTx[dst] = motion.translation.x;
      compiledMotionTy[dst] = motion.translation.y;
      compiledMotionTz[dst] = motion.translation.z;
    }
  }

  const fieldVals: Float64Array = new Float64Array(Math.max(1, fieldTotal + 4));
  const hMoved: Uint8Array = new Uint8Array(helperCount);
  const hMovedList: Int32Array = new Int32Array(helperCount);
  const hFlex: Float64Array = new Float64Array(helperCount);
  const hAbd: Float64Array = new Float64Array(helperCount);
  const hTwist: Float64Array = new Float64Array(helperCount);
  const hTx: Float64Array = new Float64Array(helperCount);
  const hTy: Float64Array = new Float64Array(helperCount);
  const hTz: Float64Array = new Float64Array(helperCount);
  const activeHelperPoses: IAutoMovieHelperPose[] = [];
  const helperPoseBox: IAutoMoviePose = {
    skeleton: "tongue",
    root: null,
    joints: [],
    helpers: activeHelperPoses,
  };
  // The solver holds the jaw's opening apart from the pose, which the palate
  // needs. The palate stops the solved pose where it is placed.
  const { ceiling: _, ...floor } = rig.floor;
  const settle: ReturnType<typeof AutoMovieGeometryRigOperations.prepareResolveHelperFollow> =
    AutoMovieGeometryRigOperations.prepareResolveHelperFollow({
      bones: [], helpers: rig.helpers, floors: [floor],
    });

  // Flat world frame arrays indexed by frameIndexOf (0 = jaw, 1..H = helpers).
  const framePx: Float64Array = new Float64Array(frameCount);
  const framePy: Float64Array = new Float64Array(frameCount);
  const framePz: Float64Array = new Float64Array(frameCount);
  const frameQx: Float64Array = new Float64Array(frameCount);
  const frameQy: Float64Array = new Float64Array(frameCount);
  const frameQz: Float64Array = new Float64Array(frameCount);
  const frameQw: Float64Array = new Float64Array(frameCount);

  // Evaluate world frames into flat arrays, matching `humanSkeletonMathRotate`
  // and `humanSkeletonMathMultiply` bit-for-bit with zero heap allocations.
  function placeFlat(
    jawPx: number,
    jawPy: number,
    jawPz: number,
    jawQx: number,
    jawQy: number,
    jawQz: number,
    jawQw: number,
  ): void {
    const local: ReturnType<typeof locals> = locals(settle(helperPoseBox));
    framePx[0] = jawPx;
    framePy[0] = jawPy;
    framePz[0] = jawPz;
    frameQx[0] = jawQx;
    frameQy[0] = jawQy;
    frameQz[0] = jawQz;
    frameQw[0] = jawQw;
    for (let i: number = 0; i < helperCount; ++i) {
      const pIdx: number = parentFrameIdx[i]!;
      const pqx: number = frameQx[pIdx]!;
      const pqy: number = frameQy[pIdx]!;
      const pqz: number = frameQz[pIdx]!;
      const pqw: number = frameQw[pIdx]!;
      const loc: (typeof local)[number] = local[i]!;
      const tx: number = loc.translation.x;
      const ty: number = loc.translation.y;
      const tz: number = loc.translation.z;
      // Exact expansion of humanSkeletonMathRotate(parent.rotation, [tx, ty, tz]).
      const ax: number = pqw * tx + pqy * tz - pqz * ty;
      const ay: number = pqw * ty - pqx * tz + pqz * tx;
      const az: number = pqw * tz + pqx * ty - pqy * tx;
      const aw: number = 0 - pqx * tx - pqy * ty - pqz * tz;
      const ox: number = aw * -pqx + ax * pqw + ay * -pqz - az * -pqy;
      const oy: number = aw * -pqy - ax * -pqz + ay * pqw + az * -pqx;
      const oz: number = aw * -pqz + ax * -pqy - ay * -pqx + az * pqw;
      const dst: number = i + 1;
      framePx[dst] = framePx[pIdx]! + ox;
      framePy[dst] = framePy[pIdx]! + oy;
      framePz[dst] = framePz[pIdx]! + oz;
      const rx: number = loc.rotation.x;
      const ry: number = loc.rotation.y;
      const rz: number = loc.rotation.z;
      const rw: number = loc.rotation.w;
      frameQx[dst] = pqw * rx + pqx * rw + pqy * rz - pqz * ry;
      frameQy[dst] = pqw * ry - pqx * rz + pqy * rw + pqz * rx;
      frameQz[dst] = pqw * rz + pqx * ry - pqy * rx + pqz * rw;
      frameQw[dst] = pqw * rw - pqx * rx - pqy * ry - pqz * rz;
    }
  }

  activeHelperPoses.length = 0;
  placeFlat(
    input.jaw.position[0]!,
    input.jaw.position[1]!,
    input.jaw.position[2]!,
    input.jaw.rotation[0],
    input.jaw.rotation[1],
    input.jaw.rotation[2],
    input.jaw.rotation[3],
  );
  const restPx: Float64Array = framePx.slice();
  const restPy: Float64Array = framePy.slice();
  const restPz: Float64Array = framePz.slice();
  const restQx: Float64Array = frameQx.slice();
  const restQy: Float64Array = frameQy.slice();
  const restQz: Float64Array = frameQz.slice();
  const restQw: Float64Array = frameQw.slice();

  // The tongue's points at rest, metres, and their weights.
  const { points, places }: ReturnType<typeof humanVisemeTongueLandmarks> =
    humanVisemeTongueLandmarks(tongue, mouth);
  const bindings: Record<
    IHumanVisemeTongueContact["point"],
    IAutoMovieHumanSkinWeightBinding
  > = {
    tip: truncateAndNormalizeWeights(
      rig.weigh(points.tip),
      "jaw",
      swapSkinJointSide,
    ),
    dorsum: truncateAndNormalizeWeights(
      rig.weigh(points.dorsum),
      "jaw",
      swapSkinJointSide,
    ),
  };

  const solved: IHumanVisemeTongue[] = [];
  for (const [viseme, contact] of Object.entries(
    HUMAN_VISEME_TONGUE_CONTACTS,
  ) as [
    AutoMovieViseme,
    IHumanVisemeTongueContact,
  ][]) {
    const motion: IHumanJawRig.IMotion | undefined = input.jaws.find(
      (m: IHumanJawRig.IMotion): boolean => m.channel === `viseme_${viseme}`,
    );
    const turn: AutoMovieQuaternionTuple = motion?.rotation ?? [0, 0, 0, 1];
    const jawRot: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
      turn,
      input.jaw.rotation,
    );
    const jawPx: number = input.jaw.position[0]!;
    const jawPy: number = input.jaw.position[1]!;
    const jawPz: number = input.jaw.position[2]!;
    const jawQx: number = jawRot[0];
    const jawQy: number = jawRot[1];
    const jawQz: number = jawRot[2];
    const jawQw: number = jawRot[3];
    // The lower mouth parts' slide, R^-1 r, added before the skinning.
    const slide: AutoMovieVector3Tuple = humanSkeletonMathRotate(
      [-turn[0], -turn[1], -turn[2], turn[3]],
      motion?.residual ?? [0, 0, 0],
    );
    const point: AutoMovieVector3Tuple = points[contact.point];
    const moved: AutoMovieVector3Tuple = [
      point[0] + slide[0],
      point[1] + slide[1],
      point[2] + slide[2],
    ];
    const binding: IAutoMovieHumanSkinWeightBinding = bindings[contact.point];
    const fields: readonly (keyof IAutoMovieHumanTonguePose)[] =
      contact.point === "tip"
        ? ["protrusion", "height", "tipElevation", "curl"]
        : ["height", "protrusion"];
    const activeFieldIds: Int32Array = Int32Array.from(
      fields.map((field: keyof IAutoMovieHumanTonguePose): number =>
        getFieldId(field),
      ),
    );
    function pose(values: readonly number[]): IAutoMovieHumanTonguePose {
      return Object.fromEntries(
        fields.map(
          (
            field: keyof IAutoMovieHumanTonguePose,
            k: number,
          ): [string, number] => [
            field,
            values[k]!,
          ],
        ),
      );
    }
    // Pre-pack active binding influences into flat arrays for zero-alloc skinning.
    const activeBindCount: number = binding.joints.reduce(
      (acc: number, _: AutoMovieSkinJoint, k: number): number =>
        acc + (binding.weights[k] === 0 ? 0 : 1),
      0,
    );
    const bindFrameIdx: Int32Array = new Int32Array(activeBindCount);
    const bindWeight: Float64Array = new Float64Array(activeBindCount);
    const bindOffX: Float64Array = new Float64Array(activeBindCount);
    const bindOffY: Float64Array = new Float64Array(activeBindCount);
    const bindOffZ: Float64Array = new Float64Array(activeBindCount);
    let bCursor: number = 0;
    for (let k: number = 0; k < binding.joints.length; ++k) {
      const w: number = binding.weights[k]!;
      if (w === 0) continue;
      const fIdx: number = frameIndexOf.get(binding.joints[k]!)!;
      const off: AutoMovieVector3Tuple = humanSkeletonMathRotate(
        [-restQx[fIdx]!, -restQy[fIdx]!, -restQz[fIdx]!, restQw[fIdx]!],
        [
          moved[0] - restPx[fIdx]!,
          moved[1] - restPy[fIdx]!,
          moved[2] - restPz[fIdx]!,
        ],
      );
      bindFrameIdx[bCursor] = fIdx;
      bindWeight[bCursor] = w;
      bindOffX[bCursor] = off[0];
      bindOffY[bCursor] = off[1];
      bindOffZ[bCursor] = off[2];
      ++bCursor;
    }

    const reachOut: AutoMovieVector3Tuple = [0, 0, 0];
    function reachInto(values: readonly number[]): void {
      if (counts !== undefined) counts.reachCalls += 1;
      for (let k: number = 0; k < activeFieldIds.length; ++k)
        fieldVals[activeFieldIds[k]!] = values[k]!;
      let movedHelpers: number = 0;
      for (let m: number = 0; m < compiledMotionCount; ++m) {
        const fv: number = fieldVals[compiledMotionField[m]!]!;
        if (Math.sign(fv) !== compiledMotionDir[m]!) continue;
        const w: number = Math.abs(fv);
        if (w === 0) continue;
        const h: number = compiledMotionHelper[m]!;
        if (hMoved[h] === 0) {
          hMoved[h] = 1;
          hMovedList[movedHelpers++] = h;
        }
        hFlex[h] = hFlex[h]! + w * compiledMotionFlex[m]!;
        hAbd[h] = hAbd[h]! + w * compiledMotionAbd[m]!;
        hTwist[h] = hTwist[h]! + w * compiledMotionTwist[m]!;
        hTx[h] = hTx[h]! + w * compiledMotionTx[m]!;
        hTy[h] = hTy[h]! + w * compiledMotionTy[m]!;
        hTz[h] = hTz[h]! + w * compiledMotionTz[m]!;
      }
      for (let k: number = 0; k < activeFieldIds.length; ++k)
        fieldVals[activeFieldIds[k]!] = 0;
      activeHelperPoses.length = 0;
      for (let h: number = 0; h < helperCount; ++h) {
        if (hMoved[h] === 0) continue;
        const hp: IMutableHelperPose = reusableHelperPoses[h]!;
        const f: number = hFlex[h]!;
        hp.flexion =
          f === 0
            ? null
            : flexHasRange[h] === 1
              ? Math.min(flexMax[h]!, Math.max(flexMin[h]!, f))
              : 0;
        const a: number = hAbd[h]!;
        hp.abduction =
          a === 0
            ? null
            : abdHasRange[h] === 1
              ? Math.min(abdMax[h]!, Math.max(abdMin[h]!, a))
              : 0;
        const t: number = hTwist[h]!;
        hp.twist =
          t === 0
            ? null
            : twistHasRange[h] === 1
              ? Math.min(twistMax[h]!, Math.max(twistMin[h]!, t))
              : 0;
        const tx: number = hTx[h]!;
        const ty: number = hTy[h]!;
        const tz: number = hTz[h]!;
        if (tx === 0 && ty === 0 && tz === 0) {
          hp.translation = null;
        } else if (slideHasRange[h] === 0) {
          hp.translation = null;
        } else {
          const sv: IAutoMovieVector3 = reusableSlideVecs[h]!;
          sv.x = Math.min(slideMaxX[h]!, Math.max(slideMinX[h]!, tx));
          sv.y = Math.min(slideMaxY[h]!, Math.max(slideMinY[h]!, ty));
          sv.z = Math.min(slideMaxZ[h]!, Math.max(slideMinZ[h]!, tz));
          hp.translation = sv;
        }
        activeHelperPoses.push(hp);
      }
      for (let i: number = 0; i < movedHelpers; ++i) {
        const h: number = hMovedList[i]!;
        hMoved[h] = 0;
        hFlex[h] = 0;
        hAbd[h] = 0;
        hTwist[h] = 0;
        hTx[h] = 0;
        hTy[h] = 0;
        hTz[h] = 0;
      }
      placeFlat(jawPx, jawPy, jawPz, jawQx, jawQy, jawQz, jawQw);
      let oxSum: number = 0;
      let oySum: number = 0;
      let ozSum: number = 0;
      for (let k: number = 0; k < activeBindCount; ++k) {
        const fIdx: number = bindFrameIdx[k]!;
        const w: number = bindWeight[k]!;
        const vx: number = bindOffX[k]!;
        const vy: number = bindOffY[k]!;
        const vz: number = bindOffZ[k]!;
        const qx: number = frameQx[fIdx]!;
        const qy: number = frameQy[fIdx]!;
        const qz: number = frameQz[fIdx]!;
        const qw: number = frameQw[fIdx]!;
        const ax: number = qw * vx + qy * vz - qz * vy;
        const ay: number = qw * vy - qx * vz + qz * vx;
        const az: number = qw * vz + qx * vy - qy * vx;
        const aw: number = 0 - qx * vx - qy * vy - qz * vz;
        const rx: number = aw * -qx + ax * qw + ay * -qz - az * -qy;
        const ry: number = aw * -qy - ax * -qz + ay * qw + az * -qx;
        const rz: number = aw * -qz + ax * -qy - ay * -qx + az * qw;
        oxSum += w * (rx + framePx[fIdx]!);
        oySum += w * (ry + framePy[fIdx]!);
        ozSum += w * (rz + framePz[fIdx]!);
      }
      reachOut[0] = oxSum;
      reachOut[1] = oySum;
      reachOut[2] = ozSum;
    }

    const target: AutoMovieVector3Tuple = places[contact.place];
    const targetX: number = target[0];
    const targetY: number = target[1];
    const values: number[] = solveSignedControls(
      fields.length,
      (x: readonly number[]): number[] => {
        reachInto(x);
        const res: number[] = new Array<number>(2 + x.length);
        res[0] = reachOut[0] - targetX;
        res[1] = reachOut[1] - targetY;
        for (let k: number = 0; k < x.length; ++k) res[2 + k] = EFFORT * x[k]!;
        return res;
      },
      counts,
    );
    reachInto(values);
    solved.push({
      viseme,
      pose: pose(values),
      contact,
      target,
      reached: [reachOut[0], reachOut[1], reachOut[2]],
    });
  }
  return solved;
}

/**
 * The miss, metres, one field's full motion costs as much as: small, so the
 * contact closes to a small fraction of a millimetre and the fields only
 * break the tie among the poses that close it (Own).
 */
const EFFORT: number = 1e-4;

/**
 * Each sign drives a different set of joints. A central difference across
 * zero averages two unrelated derivatives. Enumerate the two or four
 * controls' sign combinations and solve on each smooth box. Keep the
 * smallest complete objective, including effort.
 */
function solveSignedControls(
  n: number,
  f: (x: readonly number[]) => number[],
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number },
): number[] {
  const origin: number[] = new Array<number>(n).fill(0);
  const residual: number[] = f(origin);
  const initial: number = squaredCost(residual);
  let best: number = initial;
  let result: number[] = origin;
  if (best === 0) return result;
  const derivatives: number[][] = [];
  for (let k: number = 0; k < n; ++k)
    for (const step of [STEP, -STEP]) {
      const sample: number[] = [...origin];
      sample[k] = step;
      derivatives.push(
        f(sample).map(
          (v: number, i: number): number => (v - residual[i]!) / STEP,
        ),
      );
    }
  const signedScratch: number[] = new Array<number>(n);
  for (let mask: number = 0; mask < AutoMovieGeometryMath.pow(2, n); ++mask) {
    if (counts !== undefined) counts.signBoxes += 1;
    const sign: number[] = Array.from(
      { length: n },
      (_: unknown, k: number): number => mask & (1 << k) ? -1 : 1,
    );
    const [values, cost]: [number[], number] = levenbergMarquardt(
      origin,
      residual,
      initial,
      sign.map(
        (s: number, k: number): number[] => derivatives[2 * k + Number(s < 0)]!,
      ),
      (x: readonly number[]): number[] => {
        for (let k: number = 0; k < n; ++k) signedScratch[k] = sign[k]! * x[k]!;
        return f(signedScratch);
      },
      counts,
    );
    if (cost < best) {
      best = cost;
      result =
        values.map((value: number, k: number): number => sign[k]! * value);
    }
  }
  return result;
}

/** The residual includes both landmark error and control effort. */
function squaredCost(r: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < r.length; ++i) {
    const v: number = r[i]!;
    sum += v * v;
  }
  return sum;
}

/**
 * Minimise the squared residual over one unit box. Use Marquardt's diagonal
 * scaling, one-sided differences at the bounds and the active set from
 * SciPy 1.15.3, scipy.optimize._lsq.dogbox (BSD-3-Clause).
 */
function levenbergMarquardt(
  origin: number[],
  residual: number[],
  initial: number,
  first: number[][],
  f: (x: readonly number[]) => number[],
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number },
): [number[], number] {
  function clamp(v: number): number {
    return Math.max(0, Math.min(1, v));
  }
  const n: number = origin.length;
  const m: number = residual.length;
  let x: number[] = origin;
  let r: number[] = residual;
  let c: number = initial;
  let lambda: number = 1e-3;
  let iterations: number = 0;

  // Hoist flat scratch buffers across LM iterations to avoid per-step array
  // and matrix boxing while preserving exact floating-point evaluation order.
  const probeUp: number[] = new Array<number>(n);
  const probeDown: number[] = new Array<number>(n);
  const cols: Float64Array = new Float64Array(n * m);
  const normalA: Float64Array = new Float64Array(n * n);
  const grad: Float64Array = new Float64Array(n);
  const aug: Float64Array = new Float64Array(n * (n + 1));
  const step: Float64Array = new Float64Array(n);
  const nextBuf: number[] = new Array<number>(n);

  for (let iteration: number = 0; iteration < 200; ++iteration) {
    ++iterations;
    const reuseCount: number = x === origin ? first.length : 0;
    for (let k: number = 0; k < reuseCount; ++k) {
      const src: number[] = first[k]!;
      const cOff: number = k * m;
      for (let i: number = 0; i < m; ++i) cols[cOff + i] = src[i]!;
    }
    for (let k: number = reuseCount; k < n; ++k) {
      for (let j: number = 0; j < n; ++j) {
        const xv: number = x[j]!;
        probeUp[j] = xv;
        probeDown[j] = xv;
      }
      const xk: number = x[k]!;
      const upK: number = clamp(xk + STEP);
      const downK: number = clamp(xk - STEP);
      probeUp[k] = upK;
      probeDown[k] = downK;
      const ru: number[] = upK === xk ? r : f(probeUp);
      const rd: number[] = downK === xk ? r : f(probeDown);
      const span: number = upK - downK;
      const cOff: number = k * m;
      for (let i: number = 0; i < m; ++i)
        cols[cOff + i] = (ru[i]! - rd[i]!) / span;
    }
    for (let i: number = 0; i < n; ++i) {
      const ciOff: number = i * m;
      for (let j: number = 0; j < n; ++j) {
        const cjOff: number = j * m;
        let s: number = 0;
        for (let l: number = 0; l < m; ++l)
          s += cols[ciOff +
          l]! * cols[cjOff +
          l]!;
        normalA[i * n + j] = s;
      }
      let sg: number = 0;
      for (let l: number = 0; l < m; ++l) sg += cols[ciOff + l]! * r[l]!;
      grad[i] = sg;
    }
    for (let k: number = 0; k < n; ++k) {
      if (!((x[k] === 0 && grad[k]! > 0) || (x[k] === 1 && grad[k]! < 0)))
        continue;
      for (let j: number = 0; j < n; ++j) {
        normalA[k * n + j] = 0;
        normalA[j * n + k] = 0;
      }
      normalA[k * n + k] = 1;
      grad[k] = 0;
    }
    // Rejection changes the damping only. Keep the Jacobian and its
    // normal equations until there is a new point to differentiate.
    for (;;) {
      solveLinearFlat(normalA, grad, lambda, n, aug, step);
      let same: boolean = true;
      for (let k: number = 0; k < n; ++k) {
        const v: number = clamp(x[k]! + step[k]!);
        nextBuf[k] = v;
        if (v !== x[k]) same = false;
      }
      if (same) {
        if (counts !== undefined) counts.lmIterations += iterations;
        return [x, c];
      }
      const rn: number[] = f(nextBuf);
      const cn: number = squaredCost(rn);
      if (cn < c) {
        let movedSq: number = 0;
        const accepted: number[] = new Array<number>(n);
        for (let k: number = 0; k < n; ++k) {
          const v: number = nextBuf[k]!;
          const d: number = v - x[k]!;
          movedSq += d * d;
          accepted[k] = v;
        }
        const moved: number = Math.sqrt(movedSq);
        x = accepted;
        r = rn;
        c = cn;
        lambda = Math.max(1e-9, lambda / 3);
        if (moved < 1e-9) {
          if (counts !== undefined) counts.lmIterations += iterations;
          return [x, c];
        }
        break;
      } else {
        ++iteration;
        lambda *= 4;
        if (iteration === 200 || lambda > 1e9) {
          if (counts !== undefined) counts.lmIterations += iterations;
          return [x, c];
        }
      }
    }
  }
  if (counts !== undefined) counts.lmIterations += iterations;
  return [x, c];
}

/** The central difference's half step, field units. */
const STEP: number = 1e-4;

/** Solve `(A + lambda * diag(A)) x = -g` by Gaussian elimination with partial pivoting into `out`. */
function solveLinearFlat(
  a: Float64Array,
  g: Float64Array,
  lambda: number,
  n: number,
  m: Float64Array,
  out: Float64Array,
): void {
  const cols: number = n + 1;
  const diagScale: number = 1 + lambda;
  for (let row: number = 0; row < n; ++row) {
    const aOff: number = row * n;
    const mOff: number = row * cols;
    for (let col: number = 0; col < n; ++col) {
      const v: number = a[aOff + col]!;
      m[mOff + col] = row === col ? v * diagScale : v;
    }
    m[mOff + n] = -g[row]!;
  }
  for (let col: number = 0; col < n; ++col) {
    let pivot: number = col;
    let best: number = Math.abs(m[col * cols + col]!);
    for (let row: number = col + 1; row < n; ++row) {
      const val: number = Math.abs(m[row * cols + col]!);
      if (val > best) {
        best = val;
        pivot = row;
      }
    }
    if (pivot !== col) {
      const cOff: number = col * cols;
      const pOff: number = pivot * cols;
      for (let j: number = col; j <= n; ++j) {
        const tmp: number = m[cOff + j]!;
        m[cOff + j] = m[pOff + j]!;
        m[pOff + j] = tmp;
      }
    }
    const cOff: number = col * cols;
    const d: number = m[cOff + col]!;
    if (d === 0) continue;
    for (let row: number = col + 1; row < n; ++row) {
      const rOff: number = row * cols;
      const k: number = m[rOff + col]! / d;
      for (let j: number = col; j <= n; ++j)
        m[rOff + j] = m[rOff + j]! - k * m[cOff + j]!;
    }
  }
  for (let row: number = n - 1; row >= 0; --row) {
    const rOff: number = row * cols;
    const d: number = m[rOff + row]!;
    if (d === 0) {
      out[row] = 0;
      continue;
    }
    let s: number = m[rOff + n]!;
    for (let j: number = row + 1; j < n; ++j) s -= m[rOff + j]! * out[j]!;
    out[row] = s / d;
  }
}
