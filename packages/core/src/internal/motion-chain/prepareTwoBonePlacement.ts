import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHingedArmSpan } from "../../internal/hinged-arm-fit/readHingedArmSpan";
import { softenTwoBoneDistance } from "../../internal/kinematics/softenTwoBoneDistance";
import { AutoMovieCoreMath } from "../../math/AutoMovieCoreMath";
import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionTwoBone } from "../../motion/AutoMovieCoreMotionTwoBone";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import { ROUNDING } from "./prepare-two-bone-placement/ROUNDING";
import { lengthRefusal } from "./prepare-two-bone-placement/lengthRefusal";
import { weighted } from "./prepare-two-bone-placement/weighted";

/**
 * Adapt ozz-animation's ComputeMidJoint, ComputeStartJoint and WeightOutput
 * (744eb9d, src/animation/runtime/ik_two_bone_job.cc, MIT) to rigid frames.
 * The shared hinge span replaces the planar triangle coefficients for a skew
 * axis. The positive opening convention selects the same branch.
 */
export function prepareTwoBonePlacement(
  job: AutoMovieCoreMotionTwoBone.IJob,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionTwoBone.IPrepared, never>
  | IKernelRefusal<AutoMovieCoreMotionTwoBone.RefusalKind> {
  const upper: IAutoMovieVector3 = { ...job.mid };
  const lower: IAutoMovieVector3 = { ...job.end };
  const upperLength: number = AutoMovieCoreVector3.length(upper);
  const lowerLength: number = AutoMovieCoreVector3.length(lower);
  if (upperLength <= 0) return lengthRefusal("mid", upperLength);
  if (lowerLength <= 0) return lengthRefusal("end", lowerLength);

  const baseRoot: IAutoMovieQuaternion = { ...job.base.root };
  const baseMid: IAutoMovieQuaternion = { ...job.base.mid };
  const scale: number = Math.max(upperLength, lowerLength);
  const geometry: IAutoMovieHingedArmSpan.IGeometry | null = readHingedArmSpan({
    midOffset: { x: upper.x / scale, y: upper.y / scale, z: upper.z / scale },
    endOffset: { x: lower.x / scale, y: lower.y / scale, z: lower.z / scale },
    midRest: baseMid,
    hinge: job.hinge,
  });
  if (geometry === null)
    return {
      success: false,
      type: "hinge",
      axis: "hinge",
      value: 0,
      feasible: null,
      fix: "Give the mid joint a nonzero hinge axis across both bones.",
    };

  const { hinge, k, phase, span }: IAutoMovieHingedArmSpan.IGeometry = geometry;
  const minimum: number = Math.sqrt(Math.max(0, k - span));
  const maximum: number = Math.sqrt(k + span);
  const turnHinge: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(hinge);
  const inverseBaseRoot: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.inverse(baseRoot);
  const hingeInRoot: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    baseMid,
    hinge,
  );
  const upperDirection: IAutoMovieVector3 =
    AutoMovieCoreVector3.normalize(upper);
  const baseEnd: IAutoMovieVector3 = tip(baseMid);

  function tip(mid: IAutoMovieQuaternion): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      upper,
      AutoMovieCoreQuaternion.rotateVector(mid, lower),
    );
  }

  function at(
    target: AutoMovieCoreMotionTwoBone.ITarget,
  ): AutoMovieCoreMotionTwoBone.IPlaced {
    const weight: number = AutoMovieCoreMath.clampUnitInterval(
      target.weight ?? 1,
    );
    const toLocal: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      inverseBaseRoot,
      AutoMovieCoreQuaternion.inverse(target.parent.rotation),
    );
    const displacement: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      target.target,
      target.parent.position,
    );
    const goal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      toLocal,
      displacement,
    );
    if (weight === 0)
      return {
        root: { ...baseRoot },
        mid: { ...baseMid },
        reached: false,
        residual: AutoMovieCoreVector3.distance(baseEnd, goal),
      };

    const distance: number = AutoMovieCoreVector3.length(displacement) / scale;
    const onset: number =
      maximum * AutoMovieCoreMath.clampUnitInterval(target.soften ?? 1);
    const softened: number =
      distance > onset && maximum > onset
        ? softenTwoBoneDistance(distance, onset, maximum - onset)
        : distance;
    // A rounded endpoint radius can map to a cosine just inside [-1, 1].
    // Select the endpoint in distance space before acos amplifies that error.
    const angleFromExtension: number =
      softened >= maximum
        ? 0
        : softened <= minimum
          ? Math.PI
          : Math.acos(
              AutoMovieCoreMath.clamp(
                (softened * softened - k) / span,
                -1,
                1,
              ),
            );
    const bend: IAutoMovieQuaternion = turnHinge(
      ((phase - angleFromExtension) * 180) / Math.PI,
    );
    const fullMid: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      baseMid,
      bend,
    );
    const fullEnd: IAutoMovieVector3 = tip(fullMid);
    const aim: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
      fullEnd,
      goal,
    );
    let root: IAutoMovieQuaternion = aim;
    if (distance > 0) {
      const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(goal);
      const pole: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        toLocal,
        AutoMovieCoreVector3.normalize(target.pole),
      );
      const reference: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
        axis,
        pole,
      );
      let swivel: number = target.twist ?? 0;
      if (AutoMovieCoreVector3.length(reference) > ROUNDING) {
        const normal: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
          AutoMovieCoreVector3.normalize(fullEnd),
          upperDirection,
        );
        const aimed: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          aim,
          AutoMovieCoreVector3.length(normal) > ROUNDING
            ? normal
            : hingeInRoot,
        );
        swivel +=
          (Math.atan2(
            AutoMovieCoreVector3.dot(
              axis,
              AutoMovieCoreVector3.cross(aimed, reference),
            ),
            AutoMovieCoreVector3.dot(aimed, reference),
          ) * 180) /
          Math.PI;
      }
      if (swivel !== 0)
        root = AutoMovieCoreQuaternion.multiply(
          axisAngle(axis, swivel),
          aim,
        );
    }
    const rootCorrection: IAutoMovieQuaternion = weighted(root, weight);
    const placedMid: IAutoMovieQuaternion =
      weight === 1
        ? fullMid
        : AutoMovieCoreQuaternion.multiply(baseMid, weighted(bend, weight));
    const placedEnd: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      rootCorrection,
      weight === 1 ? fullEnd : tip(placedMid),
    );
    return {
      root: AutoMovieCoreQuaternion.multiply(baseRoot, rootCorrection),
      mid: placedMid,
      reached: weight === 1 && distance > minimum && distance <= onset,
      residual: AutoMovieCoreVector3.distance(placedEnd, goal),
    };
  }

  return { success: true, value: { at } };
}

/*
 * ozz-animation, copyright (c) Guillaume Blanc.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
