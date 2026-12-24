import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { ISolution } from "../motion-distal-twist/ISolution";
import type { IHingedRotationModel } from "./IHingedRotationModel";
import { prepareHingedRotationModel } from "./prepareHingedRotationModel";

/**
 * Prepare the scores of the displayed effector-rotation error of one chain's
 * hinged candidates.
 */
export function kinematicsPrepareFitHingedRotationError(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
  axes: IAutoMovieJointAxes,
  rotation: IAutoMovieQuaternion,
  rig: (AutoMovieGeometryMotionKinematics.IHingedChainFitRig) | undefined,
  model: IHingedRotationModel = prepareHingedRotationModel(
    source,
    prepared,
    axes,
    rig,
  ),
): AutoMovieGeometryMotionKinematics.IHingedRotationError {
  const { lower: lowerBone, effector } = source.chain;

  const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
  const wanted: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.normalize(rotation);
  let held: IAutoMovieJointPose = rig?.held() ?? {
    bone: effector,
    flexion: null,
    abduction: null,
    twist: null,
  };
  if (rig === undefined)
    for (const joint of source.pose.joints)
      if (joint.bone === effector) held = joint;
  const effectorHeld: IAutoMovieJointPose = held;
  const {
    effectorBasis, effectorFrame, restInverse, clampLower, project,
    decomposeLower, composeLower, twist,
  }: IHingedRotationModel = model;

  // The held world rotation and its inverse: the rig's own, or composed here.
  const heldRotation: IAutoMovieQuaternion =
    rig?.heldRotation() ??
    AutoMovieGeometryQuaternion.multiply(
      rest,
      AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        effectorBasis,
        effectorFrame,
      )(effectorHeld),
    );
  const heldInverse: IAutoMovieQuaternion =
    rig?.heldRotationInverse() ??
    AutoMovieGeometryQuaternion.inverse(heldRotation);
  function readHeldRotation(): IAutoMovieQuaternion {
    return heldRotation;
  }
  function readHeldInverse(): IAutoMovieQuaternion {
    return heldInverse;
  }
  const rx: number = rest.x;
  const ry: number = rest.y;
  const rz: number = rest.z;
  const rw: number = rest.w;
  const rix: number = restInverse.x;
  const riy: number = restInverse.y;
  const riz: number = restInverse.z;
  const riw: number = restInverse.w;
  const rtx: number = rotation.x;
  const rty: number = rotation.y;
  const rtz: number = rotation.z;
  const rtw: number = rotation.w;
  const wx: number = wanted.x;
  const wy: number = wanted.y;
  const wz: number = wanted.z;
  const ww: number = wanted.w;
  return (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    preparedAbove?: IAutoMovieQuaternion,
    near?: IAutoMovieSwivelNear,
    branchLower?: AutoMovieGeometryMotionKinematics.IHingedRotationBranch,
  ): number => {
    const above: IAutoMovieQuaternion =
      preparedAbove ??
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(
          prepared.upper.worldRotation,
          upper,
        ),
        prepared.lowerRotation,
      );
    const joint: IAutoMovieJointPose =
      branchLower !== undefined
        ? branchLower.joint
        : {
            bone: lowerBone,
            ...decomposeLower(lower),
          };
    const result: ISolution | null =
      twist === null
        ? null
        : twist({
            joint,
            effector: effectorHeld,
            above,
            rotation,
            ...(near?.twist === undefined ? {} : { reference: near.twist }),
            // Without a shared branch the model's distal solver already
            // owns this composer and neutral twist.
            readArticulated: branchLower?.readArticulated,
            readUntwisted: branchLower?.readUntwisted,
            readHeldRotation,
            readHeldInverse,
          });
    const projected: AutoMovieGeometryMotionDistalTwist.IProjection | undefined =
      result?.projection;
    let lowQ: IAutoMovieQuaternion;
    if (result === null) {
      // Swivel changes the upper frame, but the branch owns a single
      // articulation. A live clamp still has to admit it on every reading.
      const admitted: IAutoMovieJointPose = clampLower({ ...joint });
      lowQ = branchLower !== undefined &&
        admitted.bone === joint.bone &&
        Object.is(admitted.flexion, joint.flexion) &&
        Object.is(admitted.abduction, joint.abduction) &&
        Object.is(admitted.twist, joint.twist)
        ? branchLower.readArticulated()
        : composeLower(admitted);
    } else lowQ = result.lowerQuaternion ?? composeLower(result.joint);
    // Inline mid = above * lowQ, invMid = inverse(mid), local = normalize(restInverse * (invMid * rotation)).
    const abx: number = above.x;
    const aby: number = above.y;
    const abz: number = above.z;
    const abw: number = above.w;
    const lqx: number = lowQ.x;
    const lqy: number = lowQ.y;
    const lqz: number = lowQ.z;
    const lqw: number = lowQ.w;
    const mx: number = abw * lqx + abx * lqw + aby * lqz - abz * lqy;
    const my: number = abw * lqy - abx * lqz + aby * lqw + abz * lqx;
    const mz: number = abw * lqz + abx * lqy - aby * lqx + abz * lqw;
    const mw: number = abw * lqw - abx * lqx - aby * lqy - abz * lqz;
    const mSq: number = mx * mx + my * my + mz * mz + mw * mw;
    let imx: number;
    let imy: number;
    let imz: number;
    let imw: number;
    if (mSq > 1e-300 && mSq < 1e300) {
      const invM: number = 1 / Math.sqrt(mSq);
      imx = -mx * invM;
      imy = -my * invM;
      imz = -mz * invM;
      imw = mw * invM;
    } else {
      const invMid: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse({
        x: mx,
        y: my,
        z: mz,
        w: mw,
      });
      imx = invMid.x;
      imy = invMid.y;
      imz = invMid.z;
      imw = invMid.w;
    }
    const cx: number = imw * rtx + imx * rtw + imy * rtz - imz * rty;
    const cy: number = imw * rty - imx * rtz + imy * rtw + imz * rtx;
    const cz: number = imw * rtz + imx * rty - imy * rtx + imz * rtw;
    const cw: number = imw * rtw - imx * rtx - imy * rty - imz * rtz;
    const ex: number = riw * cx + rix * cw + riy * cz - riz * cy;
    const ey: number = riw * cy - rix * cz + riy * cw + riz * cx;
    const ez: number = riw * cz + rix * cy - riy * cx + riz * cw;
    const ew: number = riw * cw - rix * cx - riy * cy - riz * cz;
    const eSq: number = ex * ex + ey * ey + ez * ez + ew * ew;
    let lx: number;
    let ly: number;
    let lz: number;
    let lw: number;
    if (eSq > 1e-300 && eSq < 1e300) {
      const invE: number = 1 / Math.sqrt(eSq);
      lx = ex * invE;
      ly = ey * invE;
      lz = ez * invE;
      lw = ew * invE;
    } else {
      const normLocal: IAutoMovieQuaternion =
        AutoMovieGeometryQuaternion.normalize({
          x: ex,
          y: ey,
          z: ez,
          w: ew,
        });
      lx = normLocal.x;
      ly = normLocal.y;
      lz = normLocal.z;
      lw = normLocal.w;
    }
    // The selected distal score already projected this exact demand. The
    // actual clamped lower joint is recomposed; reuse only component equality,
    // since it may differ from the raw articulation used by a score.
    const selected: IAutoMovieQuaternion =
      projected !== undefined &&
      Object.is(projected.local.x, lx) &&
      Object.is(projected.local.y, ly) &&
      Object.is(projected.local.z, lz) &&
      Object.is(projected.local.w, lw)
        ? projected.quaternion
        : project.withQuaternion({ x: lx, y: ly, z: lz, w: lw }).quaternion;
    // Inline shown = (mid * rest) * selected, then angleAfterNormalize(shown, wanted).
    const mrx: number = mw * rx + mx * rw + my * rz - mz * ry;
    const mry: number = mw * ry - mx * rz + my * rw + mz * rx;
    const mrz: number = mw * rz + mx * ry - my * rx + mz * rw;
    const mrw: number = mw * rw - mx * rx - my * ry - mz * rz;
    const sx: number = selected.x;
    const sy: number = selected.y;
    const sz: number = selected.z;
    const sw: number = selected.w;
    const shx: number = mrw * sx + mrx * sw + mry * sz - mrz * sy;
    const shy: number = mrw * sy - mrx * sz + mry * sw + mrz * sx;
    const shz: number = mrw * sz + mrx * sy - mry * sx + mrz * sw;
    const shw: number = mrw * sw - mrx * sx - mry * sy - mrz * sz;
    const shSq: number = shx * shx + shy * shy + shz * shz + shw * shw;
    let angleRad: number;
    if (shSq > 1e-300 && shSq < 1e300) {
      const invSh: number = 1 / Math.sqrt(shSq);
      const ax: number = -shx * invSh;
      const ay: number = -shy * invSh;
      const az: number = -shz * invSh;
      const aw: number = shw * invSh;
      const dx: number = aw * wx + ax * ww + ay * wz - az * wy;
      const dy: number = aw * wy - ax * wz + ay * ww + az * wx;
      const dz: number = aw * wz + ax * wy - ay * wx + az * ww;
      const dw: number = aw * ww - ax * wx - ay * wy - az * wz;
      angleRad = 2 * Math.atan2(Math.hypot(dx, dy, dz), Math.abs(dw));
    } else {
      angleRad = AutoMovieGeometryQuaternion.angleAfterNormalize(
        { x: shx, y: shy, z: shz, w: shw },
        wanted,
      );
    }
    return (angleRad * 180) / Math.PI;
  };
}
