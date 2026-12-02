import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanPartnerClearOnto } from "../../compose/internal/humanPartnerClearOnto";
import { touchHoldRests } from "../../touch/internal/touchHoldRests";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * A place-over-head plan whose arms keep clear of the partner they dress: the
 * partner's body, over which the hands carry the loop and down to whose
 * shoulders they lower it, is both arms' obstacle at every second the trajectory is
 * planned on (`AutoMovieMotionHumanPartnerClear`), read as the partner stands
 * then, as the partner audit reads it; the segments at either shoulder are the
 * ones the hands lie on there (`touchHoldRests`), every other one only in the
 * arms' way. A demand that leaves the arms out (the arms on their trajectory) reads
 * neither their goals nor the partner.
 * Parameter body: The dresser's body.
 * Parameter plan: The law's plan, whose posture writes both arms' goals.
 * Parameter partner: The partner's reader.
 * Parameter start: The plan's start on the performance's clock, seconds.
 * Returns: The plan with each arm goal's `clear` and `rests` extended by the
 * partner's segments.
 */
export function placeOverHeadPartner(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  partner: IAutoMovieMotionHumanPerformerReader,
  start: number,
): IAutoMovieMotionHumanActionPlan {
  const shoulders: ReturnType<typeof touchHoldRests>[] = [
    touchHoldRests(partner.body, "shoulderLeft", body.measure.hand),
    touchHoldRests(partner.body, "shoulderRight", body.measure.hand),
  ];
  // The resting surface can ride a bone without a collider. Read those
  // carriers together with the collision bones in one displayed pose.
  const collision = partner.body.colliders.bones;
  const carriers = [
    partner.body.surfaces.regions.shoulderLeft?.bone,
    partner.body.surfaces.regions.shoulderRight?.bone,
  ].flatMap((bone) => (bone === undefined ? [] : [bone]));
  // A bone named twice is read once by the pose demand, so the carriers join
  // the collision bones as they are.
  const demand = [...collision, ...carriers];
  const place: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(partner.body, collision);
  const onLeft: ReturnType<typeof prepareHumanPartnerClearOnto> =
    prepareHumanPartnerClearOnto("leftArm");
  const onRight: ReturnType<typeof prepareHumanPartnerClearOnto> =
    prepareHumanPartnerClearOnto("rightArm");
  return {
    ...plan,
    posture: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const shown: IAutoMovieMotionHumanPosture = plan.posture(
        t,
        channels,
        projection,
      );
      if (
        shown.limbs.leftArm === undefined &&
        shown.limbs.rightArm === undefined
      )
        return shown;
      const now: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]> =
        partner.bones(start + t, demand);
      const segments: IAutoMovieMotionHumanColliders.IPlaced[] = place(now);
      const lies: ReturnType<ReturnType<typeof touchHoldRests>>[] =
        shoulders.map(
          (
            read: ReturnType<typeof touchHoldRests>,
          ): ReturnType<ReturnType<typeof touchHoldRests>> => read(now),
        );
      const resting: ReturnType<ReturnType<typeof touchHoldRests>> = (
        segment: IAutoMovieMotionHumanColliders.IPlaced,
      ): boolean =>
        lies.some(
          (lie: ReturnType<ReturnType<typeof touchHoldRests>>): boolean =>
            lie(segment),
        );
      const clear: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      const rests: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      for (const segment of segments)
        (resting(segment) ? rests : clear).push(segment);
      return onRight(onLeft(shown, clear, rests), clear, rests);
    },
  };
}
