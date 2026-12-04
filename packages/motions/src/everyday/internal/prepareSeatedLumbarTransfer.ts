import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { prepareSeatedPairDepth } from "./prepareSeatedPairDepth";

/*
 * Find how much flexion the thorax must take from the lumbar spine when the
 * seat first bears. The pelvis, feet and total forward inclination stay at the
 * original contact key.
 */
export function prepareSeatedLumbarTransfer(
  body: IAutoMovieMotionHumanBody,
): (peak: IAutoMovieMotionHumanPosture) => number {
  const maximum: number | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "chest",
      body.bones[AutoMovieEngineBoneIndex.chest]?.constraint ?? null,
    )?.flexion?.max;
  const left: ReturnType<typeof prepareSeatedPairDepth> =
    prepareSeatedPairDepth(body, "spine", "leftUpperLeg");
  const right: ReturnType<typeof prepareSeatedPairDepth> = prepareSeatedPairDepth(
    body,
    "spine",
    "rightUpperLeg",
  );
  const requested: readonly AutoMovieHumanoidBone[] = ["spine"];
  const readSpine: IHumanPoseBones = preparePoseBones(body, requested);
  const placeSpine: ReturnType<typeof prepareHumanCollidersPlaced<undefined>> =
    prepareHumanCollidersPlaced(body, requested);
  const frozen: ReturnType<typeof GymnasticsFlight.prepareFrozen> =
    GymnasticsFlight.prepareFrozen(body);
  const readBones: IHumanPoseBones = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const resolveSpine: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  // The spine's collider among the placed ones, in the order of the body's.
  const spineIndex: number = body.colliders.segments.findIndex(
    (segment): boolean => segment.bone === "spine",
  );
  return (peak: IAutoMovieMotionHumanPosture): number => {
    const pose: IAutoMovieMotionHumanPosture = frozen(peak);
    const spine: NonNullable<typeof pose.joints.spine> = pose.joints.spine ?? [
      0, 0, 0,
    ];
    const chest: NonNullable<typeof pose.joints.chest> = pose.joints.chest ?? [
      0, 0, 0,
    ];
    const limit: number = Math.min(spine[0], (maximum ?? chest[0]) - chest[0]);
    if (limit <= 0) return 0;
    const placed: ReturnType<typeof place> = place(
      readBones(resolve(pose).pose),
    );
    if (Math.max(left(placed), right(placed)) === 0) return 0;
    function touching(angle: number): boolean {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...pose.joints,
        spine: [spine[0] - angle, spine[1], spine[2]],
        chest: [chest[0] + angle, chest[1], chest[2]],
      };
      const native: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveSpine({ ...pose, joints });
      const probed: ReturnType<typeof place> = [
        ...placed.slice(0, spineIndex),
        placeSpine(readSpine(native.pose))[0]!,
        ...placed.slice(spineIndex + 1),
      ];
      return Math.max(left(probed), right(probed)) > 0;
    }
    if (touching(limit)) return 0;
    return AutoMovieEngineMath.bracketedBisection(
      touching,
      0,
      limit,
      AutoMovieEngineRomTolerance,
    );
  };
}
