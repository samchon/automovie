import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPhysicalSoleAnchor } from "./humanPhysicalSoleAnchor";

/**
 * Seed one leg to a planted foot from a lowered body: the thigh kept where
 * the knee still stands a shank's length from the planted ankle, which the
 * body's drop gives the leg that needed it most; a leg the drop brought
 * nearer bends its knee forward, in the plane of its current bend, by the
 * law of cosines; a straight leg, which has no such plane, bends toward its
 * toes. The shank then turns by its shortest arc to the ankle and
 * the toes ride with the foot. False when the hip cannot reach the ankle.
 */
export function swingHumanPhysicalShank(
  profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
  poses: Record<string, IAutoMovieRigidTransform>,
  side: "left" | "right",
  foot: IAutoMovieRigidTransform,
): boolean {
  const upper: string = `${side}UpperLeg`;
  const lower: string = `${side}LowerLeg`;
  const ankleBone: string = `${side}Foot`;
  const toes: string = `${side}Toes`;
  const hip: IAutoMovieVector3 = humanPhysicalSoleAnchor(profile, poses, upper);
  let knee: IAutoMovieVector3 = humanPhysicalSoleAnchor(profile, poses, lower);
  let ankle: IAutoMovieVector3 = humanPhysicalSoleAnchor(
    profile,
    poses,
    ankleBone,
  );
  const target: IAutoMovieVector3 = humanPhysicalSoleAnchor(
    profile,
    { ...poses, [ankleBone]: foot },
    ankleBone,
  );
  const thigh: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(knee, hip),
  );
  const shank: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(ankle, knee),
  );
  if (
    Math.abs(
      AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(target, knee),
      ) - shank,
    ) > REACH_ROUNDOFF
  ) {
    const reach: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      target,
      hip,
    );
    const distance: number = AutoMovieCoreVector3.length(reach);
    if (distance <= 0 || distance > thigh + shank) return false;
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      reach,
      1 / distance,
    );
    const bend: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(knee, hip);
    const across = (v: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.subtract(
        v,
        AutoMovieCoreVector3.scale(axis, AutoMovieCoreVector3.dot(v, axis)),
      );
    const residual: IAutoMovieVector3 = across(bend);
    // A straight leg has no current bend plane: its residual is then only the
    // rounding of this projection, so the knee bends forward, toward the toes.
    const lift: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.length(residual) > BEND_ROUNDING * thigh
        ? residual
        : across(
            AutoMovieCoreVector3.subtract(
              humanPhysicalSoleAnchor(profile, poses, toes),
              ankle,
            ),
          ),
    );
    const angle: number = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          (thigh * thigh + distance * distance - shank * shank) /
            (2 * thigh * distance),
        ),
      ),
    );
    const bent: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      hip,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(axis, thigh * Math.cos(angle)),
        AutoMovieCoreVector3.scale(lift, thigh * Math.sin(angle)),
      ),
    );
    const turnUpper: IAutoMovieQuaternion =
      AutoMovieCoreMath.rotationBetween(
        bend,
        AutoMovieCoreVector3.subtract(bent, hip),
      );
    poses[upper] = {
      position: AutoMovieCoreVector3.add(
        hip,
        AutoMovieCoreQuaternion.rotateVector(
          turnUpper,
          AutoMovieCoreVector3.subtract(poses[upper]!.position, hip),
        ),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(
        turnUpper,
        poses[upper]!.rotation,
      ),
    };
    poses[lower] = {
      position: AutoMovieCoreVector3.add(
        bent,
        AutoMovieCoreQuaternion.rotateVector(
          turnUpper,
          AutoMovieCoreVector3.subtract(poses[lower]!.position, knee),
        ),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(
        turnUpper,
        poses[lower]!.rotation,
      ),
    };
    ankle = AutoMovieCoreVector3.add(
      bent,
      AutoMovieCoreQuaternion.rotateVector(
        turnUpper,
        AutoMovieCoreVector3.subtract(ankle, knee),
      ),
    );
    knee = bent;
  }
  const turnLower: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
    AutoMovieCoreVector3.subtract(ankle, knee),
    AutoMovieCoreVector3.subtract(target, knee),
  );
  const toesLocal: IAutoMovieRigidTransform = {
    position: AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(poses[ankleBone]!.rotation),
      AutoMovieCoreVector3.subtract(
        poses[toes]!.position,
        poses[ankleBone]!.position,
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.inverse(poses[ankleBone]!.rotation),
      poses[toes]!.rotation,
    ),
  };
  poses[lower] = {
    position: AutoMovieCoreVector3.add(
      knee,
      AutoMovieCoreQuaternion.rotateVector(
        turnLower,
        AutoMovieCoreVector3.subtract(poses[lower]!.position, knee),
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      turnLower,
      poses[lower]!.rotation,
    ),
  };
  poses[ankleBone] = foot;
  poses[toes] = {
    position: AutoMovieCoreVector3.add(
      foot.position,
      AutoMovieCoreQuaternion.rotateVector(
        foot.rotation,
        toesLocal.position,
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      foot.rotation,
      toesLocal.rotation,
    ),
  };
  return true;
}

/**
 * Below this gap between a knee's shank reach and the planted ankle, metres, the leg keeps its thigh.
 */
const REACH_ROUNDOFF: number = 1e-9;

/**
 * Relative bound on the rounding of a bend's off-axis residual: the axis
 * normalization, the three-term dot product, the scale and the subtraction
 * are eight binary64 roundings, gamma_8 = 8u with u = 2^-53 (Higham,
 * Accuracy and Stability of Numerical Algorithms, 2002, section 3.1).
 */
const BEND_ROUNDING: number = 4 * Number.EPSILON;
