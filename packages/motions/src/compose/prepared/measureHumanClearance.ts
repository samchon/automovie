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
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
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
export function prepareMeasureHumanClearance(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  touches: readonly AutoMovieHumanoidBone[],
): IHumanClearance {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const hand: string = limb.replace("Arm", "Hand");
  const sided: readonly { mine: boolean; touched: boolean }[] = model.parts.map(
    ({ bone }) => ({
      mine:
        motionHumanChannel(bone) === limb || motionHumanChannel(bone) === hand,
      touched: touches.includes(bone),
    }),
  );
  const pairs: readonly IHumanClearance.IPair[] = sided.flatMap(
    (own, part: number): IHumanClearance.IPair[] =>
      sided.flatMap((rest, other: number): IHumanClearance.IPair[] =>
        !own.mine || rest.mine || model.related[part]![other]! || rest.touched
          ? []
          : [{ part, other }],
      ),
  );
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return {
    pairs,
    held: sided.map((_unused, i: number): boolean =>
      pairs.some(
        (pair: IHumanClearance.IPair): boolean =>
          pair.part === i || pair.other === i,
      ),
    ),
    rooms: (pose: IAutoMoviePose): readonly number[] => {
      const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        HumanColliderPlacement(body, bones(pose));
      return pairs.map(({ part, other }: IHumanClearance.IPair): number => {
        const apart: number = humanLinkCertificateClearance(
          placed[part]!,
          model.parts[part]!,
          placed[other]!,
          model.parts[other]!,
        );
        const depth: number =
          apart > 0
            ? -apart
            : Math.max(
                0,
                ...AutoMovieMotionHumanAuditTangleModel.beyond(
                  model,
                  placed,
                  part,
                  other,
                ),
                ...AutoMovieMotionHumanAuditTangleModel.beyond(
                  model,
                  placed,
                  other,
                  part,
                ),
              );
        return AutoMovieEngineFilmTolerance.SELF - depth;
      });
    },
  };
}
