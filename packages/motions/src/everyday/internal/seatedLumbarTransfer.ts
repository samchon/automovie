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

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { seatedPairDepth } from "./seatedPairDepth";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * Find how much flexion the thorax must take from the lumbar spine when the
 * seat first bears. The pelvis, feet and total forward inclination stay at the
 * original contact key.
 */
export function seatedLumbarTransfer(
  body: IAutoMovieMotionHumanBody,
  peak: IAutoMovieMotionHumanPosture,
): number {
  const pose: IAutoMovieMotionHumanPosture = GymnasticsFlight.frozen(
    body,
    peak,
  );
  const spine: NonNullable<typeof pose.joints.spine> = pose.joints.spine ?? [
    0, 0, 0,
  ];
  const chest: NonNullable<typeof pose.joints.chest> = pose.joints.chest ?? [
    0, 0, 0,
  ];
  const maximum: number =
    AutoMovieEngineKinematics.getConstraint(
      "chest",
      body.bones[AutoMovieEngineBoneIndex.chest]?.constraint ?? null,
    )?.flexion?.max ?? chest[0];
  const limit: number = Math.min(spine[0], maximum - chest[0]);
  if (limit <= 0) return 0;
  const left: ReturnType<typeof seatedPairDepth> = seatedPairDepth(
    body,
    "spine",
    "leftUpperLeg",
  );
  const right: ReturnType<typeof seatedPairDepth> = seatedPairDepth(
    body,
    "spine",
    "rightUpperLeg",
  );
  const placed: ReturnType<typeof HumanColliderPlacement> =
    HumanColliderPlacement(
      body,
      poseBones(body, resolveHumanPosture(body, pose).pose),
    );
  if (Math.max(left(placed), right(placed)) === 0) return 0;
  const spineIndex: number = placed.findIndex(
    (part): boolean => part.bone === "spine",
  );
  const requested: readonly AutoMovieHumanoidBone[] = ["spine"];
  const readSpine: IHumanPoseBones = preparePoseBones(
    body,
    requested,
  );
  const placeSpine: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(body, requested);
  function touching(angle: number): boolean {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...pose.joints,
      spine: [spine[0] - angle, spine[1], spine[2]],
      chest: [chest[0] + angle, chest[1], chest[2]],
    };
    const native: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture(
        body,
        { ...pose, joints },
        undefined,
        {},
        requested,
      );
    placed[spineIndex] = placeSpine(readSpine(native.pose))[0]!;
    return Math.max(left(placed), right(placed)) > 0;
  }
  if (touching(limit)) return 0;
  return AutoMovieEngineMath.bracketedBisection(
    touching,
    0,
    limit,
    AutoMovieEngineRomTolerance,
  );
}
