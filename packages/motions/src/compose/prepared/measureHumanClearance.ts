import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { humanLinkCertificateClearance } from "../../posture/internal/humanLinkCertificateClearance";
import { poseBones } from "../../posture/internal/poseBones";
import { motionHumanChannel } from "../internal/motionHumanChannel";
import type { IHumanClearance } from "./IHumanClearance";

/*
 * The room between each of a limb's parts and each part of the rest of the body
 * in one pose, as the tangle audit reads them: the exact distance of two parts
 * that stand apart, with the skin's give, or what the give leaves of the
 * deepest probe past its reference depth. A hand's or a foot's own parts are of
 * their limb. Pairs that are one part or share a joint, and the bones the limb
 * touches by intent, are left out.
 */
export function measureHumanClearance(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  touches: readonly AutoMovieHumanoidBone[],
): IHumanClearance[] {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, poseBones(body, pose));
  const hand: string = limb.replace("Arm", "Hand");
  const mine: readonly boolean[] = placed.map(
    (part: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      motionHumanChannel(part.bone) === limb ||
      motionHumanChannel(part.bone) === hand,
  );
  const rooms: IHumanClearance[] = [];
  for (let i: number = 0; i < placed.length; ++i)
    for (let j: number = 0; j < placed.length; ++j) {
      if (!mine[i]! || mine[j]! || model.related[i]![j]!) continue;
      if (touches.includes(placed[j]!.bone)) continue;
      const apart: number = humanLinkCertificateClearance(
        placed[i]!,
        model.parts[i]!,
        placed[j]!,
        model.parts[j]!,
      );
      const depth: number =
        apart > 0
          ? -apart
          : Math.max(
              0,
              ...AutoMovieMotionHumanAuditTangleModel.beyond(
                model,
                placed,
                i,
                j,
              ),
              ...AutoMovieMotionHumanAuditTangleModel.beyond(
                model,
                placed,
                j,
                i,
              ),
            );
      rooms.push({
        part: i,
        other: j,
        room: AutoMovieEngineFilmTolerance.SELF - depth,
      });
    }
  return rooms;
}
