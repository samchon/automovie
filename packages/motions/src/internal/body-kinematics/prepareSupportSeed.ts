import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersLowest } from "../collider-placement/bounds/prepareHumanCollidersLowest";
import type { IEffector } from "./prepare-support-seed/IEffector";
import type { ILimb } from "./prepare-support-seed/ILimb";
import type { IMoved } from "./prepare-support-seed/IMoved";
import { LEFT_LEG } from "./prepare-support-seed/LEFT_LEG";
import { RIGHT_LEG } from "./prepare-support-seed/RIGHT_LEG";
import type { Seed } from "./prepare-support-seed/Seed";
import type { SeedPoint } from "./prepare-support-seed/SeedPoint";
import type { Target } from "./prepare-support-seed/Target";
import { corrected } from "./prepare-support-seed/corrected";
import { effectorOf } from "./prepare-support-seed/effectorOf";
import { kneePlacement } from "./prepare-support-seed/kneePlacement";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
 * Start a static support solve from its predecessor aligned onto the new keyed
 * contact. Knee and trunk contacts move the root, since those sites have no
 * wrist or ankle chain ending at them. Held hands and feet then counter that
 * movement through their own analytic fits. The resulting pose is a candidate
 * for the original whole-body constraint merit.
 * Parameter body: The same body as the support being fitted.
 * Returns: By the predecessor with its previously solved joint angles, the
 * authored supports, in the order of the targets, and the fit's actual
 * per-contact world placements, the candidate, absent when no knee or trunk
 * contact names a place.
 */
export function prepareSupportSeed(
  body: IAutoMovieMotionHumanBody,
): (
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
) => Seed {
  const whole: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const lowest: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  return (from, contacts, targets) => {
    const effectors: IEffector[] = [];
    for (let i: number = 0; i < contacts.length; ++i) {
      const { part } = contacts[i]!;
      const target: Target = targets[i]!;
      if (target.on !== undefined || target.axes?.length === 0) continue;
      effectors.push(effectorOf(part, target));
    }
    if (
      !effectors.some(
        ({ limb }: IEffector): boolean => limb === undefined,
      )
    )
      return undefined;

    const knees: readonly IEffector[] = effectors.filter(
      ({ limb, target }: IEffector): boolean =>
        limb === undefined && target.bone.endsWith("LowerLeg"),
    );
    const knee: IEffector | undefined =
      knees.length === 1 ? knees[0] : undefined;
    const near: ILimb = knee?.target.bone.startsWith("left")
      ? LEFT_LEG
      : RIGHT_LEG;
    const names: readonly AutoMovieHumanoidBone[] = [
      ...effectors.flatMap(
        ({ target, limb }: IEffector): AutoMovieHumanoidBone[] => [
          target.bone,
          ...(limb === undefined ? [] : [limb.end, limb.middle, limb.start]),
        ],
      ),
      ...(knee === undefined ? [] : [near.start, near.end]),
    ];
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      names,
    )(prepareResolveHumanPosture(body, names)(from).pose);
    const moved: readonly IMoved[] = effectors.map(
      (effector: IEffector): IMoved => ({
        effector,
        correction: corrected(lowest, bones, effector),
      }),
    );
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    let countX: number = 0;
    let countY: number = 0;
    let countZ: number = 0;
    for (const { effector, correction } of moved) {
      if (effector.limb !== undefined) continue;
      if (effector.x) {
        x += correction.x;
        ++countX;
      }
      if (effector.y) {
        y += correction.y;
        ++countY;
      }
      if (effector.z) {
        z += correction.z;
        ++countZ;
      }
    }
    const translation: IAutoMovieVector3 = {
      x: countX === 0 ? 0 : x / countX,
      y: countY === 0 ? 0 : y / countY,
      z: countZ === 0 ? 0 : z / countZ,
    };
    const placed: IMoved | undefined =
      knee === undefined
        ? undefined
        : moved.find(({ effector }: IMoved): boolean => effector === knee);
    const nextKnee: SeedPoint =
      placed === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            bones[placed.effector.index]!.worldPosition,
            placed.correction,
          );
    const move: IAutoMovieVector3 =
      nextKnee === undefined
        ? translation
        : (kneePlacement(bones, near, nextKnee, moved) ?? translation);
    const held: IAutoMovieMotionHumanPosture["limbs"] = moved.reduce(
      (
        limbs: IAutoMovieMotionHumanPosture["limbs"],
        { effector: { limb }, correction }: IMoved,
      ): IAutoMovieMotionHumanPosture["limbs"] => {
        if (limb === undefined) return limbs;
        const end: IAutoMovieResolvedBone = bones[limb.endAt]!;
        return limb.written(limbs, {
          point: AutoMovieEngineVector3.add(end.worldPosition, correction),
          rotation: end.worldRotation,
          bend: AutoMovieEngineVector3.add(
            bones[limb.middleAt]!.worldPosition,
            move,
          ),
          planted: true,
        });
      },
      {},
    );
    const limbs: IAutoMovieMotionHumanPosture["limbs"] =
      nextKnee === undefined || near.goal(held) !== undefined
        ? held
        : near.written(held, {
            point: AutoMovieEngineVector3.add(
              nextKnee,
              AutoMovieEngineVector3.subtract(
                bones[near.endAt]!.worldPosition,
                bones[near.middleAt]!.worldPosition,
              ),
            ),
            bend: nextKnee,
            rotation: bones[near.endAt]!.worldRotation,
            planted: true,
          });
    const shifted: IAutoMovieMotionHumanPosture = {
      ...from,
      root: AutoMovieEngineVector3.add(from.root, move),
      limbs,
    };
    const fitted: IAutoMoviePose = whole(shifted).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of fitted.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { ...shifted, joints, limbs: {} };
  };
}
