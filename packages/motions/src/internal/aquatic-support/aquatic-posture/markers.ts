import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones } from "@automovie/interface";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { Context as AquaticPostureContext } from "./Context";
import type { Limb } from "./Limb";
import { LIMBS } from "./LIMBS";
import { DESCENDANTS } from "./DESCENDANTS";
import { DIGIT } from "./DIGIT";
import { CHAIN } from "./CHAIN";

/**
 * Prepare one observation of a fixed set of canonical bones for changing
 * poses. The result contains the requested displayed centres in world
 * metres.
 */
export function markers(
  body: AquaticPostureContext["body"],
  bones: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const requested: readonly AutoMovieHumanoidBone[] = bones;
  const read: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve = prepareResolveHumanPosture(body, requested);
  const assemble = prepareAssembleHumanPosture(body);
  // A bone's place depends only on its ancestors' turns. A limb fit sets
  // only its own chain's joints, so a limb whose chain holds no ancestor of
  // a requested bone moves none of them: a hip, a hip joint or a shoulder
  // joint needs no limb fitted at all. Those goals are dropped before the
  // resolve, prepared once here; a goal riding a dropped limb's bone keeps
  // that limb (`IAutoMovieHumanLimbGoal.on`). The same pruning as
  // ozz-animation's `LocalToModelJob` `from`/`to`, which limits the update
  // to the part of the hierarchy asked for (744eb9d,
  // include/ozz/animation/runtime/local_to_model_job.h).
  const needed: readonly Limb[] = LIMBS.filter((limb: Limb): boolean =>
    DESCENDANTS[limb].some((pattern: RegExp): boolean =>
      bones.some((bone: AutoMovieHumanoidBone): boolean =>
        pattern.test(bone),
      ),
    ),
  );
  const digits: boolean = bones.some((bone: AutoMovieHumanoidBone): boolean =>
    DIGIT.test(bone),
  );
  // The limb a goal riding a bone keeps, by the bone's index, and the limbs
  // the requested bones need.
  const riders: (Limb | undefined)[] = [];
  for (const bone of Object.keys(
    AutoMovieEngineBoneIndex,
  ) as AutoMovieHumanoidBone[])
    riders[AutoMovieEngineBoneIndex[bone]] = LIMBS.find(
      (other: Limb): boolean => CHAIN[other].test(bone),
    );
  const wanted: Readonly<Record<Limb, boolean>> = {
    leftArm: needed.includes("leftArm"),
    rightArm: needed.includes("rightArm"),
    leftLeg: needed.includes("leftLeg"),
    rightLeg: needed.includes("rightLeg"),
  };
  function demanded(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    const kept: Record<Limb, boolean> = { ...wanted };
    for (let grown: boolean = true; grown; ) {
      grown = false;
      for (const limb of LIMBS) {
        if (!kept[limb]) continue;
        const on: AutoMovieHumanoidBone | undefined = posture.limbs[limb]?.on;
        const rider: Limb | undefined =
          on === undefined ? undefined : riders[AutoMovieEngineBoneIndex[on]];
        if (rider !== undefined && !kept[rider]) {
          kept[rider] = true;
          grown = true;
        }
      }
    }
    if (
      kept.leftArm &&
      kept.rightArm &&
      kept.leftLeg &&
      kept.rightLeg &&
      digits
    )
      return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of LIMBS)
      if (kept[limb] && posture.limbs[limb] !== undefined)
        limbs[limb] = posture.limbs[limb];
    if (digits) return { ...posture, limbs };
    const { digits: _digits, ...undigited } = posture;
    return { ...undigited, limbs };
  }
  // A demanded posture left with no limb goal and no digit goal resolves to
  // its own assembly: the refit of no goals returns the assembled pose and
  // the digit fit of none returns it unchanged (`refitHumanPosture`,
  // `fitHumanDigits`). So a hip or shoulder marker is read by forward
  // kinematics of that assembly alone, the same records, without the
  // posture memo's key and copies, as ozz-animation's `LocalToModelJob`
  // reads model-space joints straight from the local transforms (744eb9d,
  // `src/animation/runtime/local_to_model_job.cc`).
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones => {
    const asked: IAutoMovieMotionHumanPosture = demanded(posture);
    return read(
      asked.limbs.leftArm === undefined &&
        asked.limbs.rightArm === undefined &&
        asked.limbs.leftLeg === undefined &&
        asked.limbs.rightLeg === undefined &&
        asked.digits === undefined
        ? assemble(asked).pose
        : resolve(asked).pose,
    );
  };
}
