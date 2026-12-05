import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  prepareHumanColliderMinima,
} from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareStrikingTrunkBones } from "../../../striking-body/prepareStrikingTrunkBones";
import type { IKnockdownFloorFold } from "./IKnockdownFloorFold";
import type { IKnockdownFloorMeasure } from "./IKnockdownFloorMeasure";
import { foldPosture } from "./foldPosture";

/**
 * Prepare one plan's reader of a fold's floor height and ankle and hip offsets.
 *
 * The body stays unchanged through the plan.
 *
 * @param body The body.
 * @returns A reader of an evaluated fold, with an optional exact FK source
 *   and same-body ROM projector borrowed from the synchronous caller and
 *   never retained; it returns the three measures, metres in the root frame.
 */
export function prepareKnockdownFloorMeasure(
  body: IAutoMovieMotionHumanBody,
): (
  folded: IKnockdownFloorFold,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IKnockdownFloorMeasure {
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...body.colliders.bones,
    "hips",
    "leftFoot",
    "rightFoot",
  ];
  const read: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body, requested);
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  return (
    folded: IKnockdownFloorFold,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IKnockdownFloorMeasure => {
    const bones: ReturnType<typeof read> = read(
      foldPosture(folded),
      projection,
    );
    return {
      floor: -minimum(bones)[0]!,
      ankle:
        (bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.z +
          bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.z) /
        2,
      hips: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition.z,
    };
  };
}
