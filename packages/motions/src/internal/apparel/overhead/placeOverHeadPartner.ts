import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanPartnerClearOnto } from "../../../compose/internal/prepareHumanPartnerClearOnto";
import { prepareTouchPartnerRest } from "../../../touch/internal/prepareTouchPartnerRest";

/*
 * A place-over-head plan whose arms keep clear of the partner they dress: the
 * partner's body, over which the hands carry the loop and down to whose
 * shoulders they lower it, is both arms' obstacle at every second the trajectory is
 * planned on (`AutoMovieMotionHumanPartnerClear`), read as the partner stands
 * then, as the partner audit reads it; the segments at either shoulder are the
 * ones the hands lie on there (`prepareTouchPartnerRest`), every other one only in the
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
  // The resting surface can ride a bone without a collider. Read those
  // carriers together with the collision bones in one displayed pose.
  const collision = partner.body.colliders.bones;
  const rest = prepareTouchPartnerRest(
    partner.body,
    collision,
    ["shoulderLeft", "shoulderRight"],
    body.measure.hand,
  );
  const carriers = [
    partner.body.surfaces.regions.shoulderLeft?.bone,
    partner.body.surfaces.regions.shoulderRight?.bone,
  ].flatMap((bone) => (bone === undefined ? [] : [bone]));
  // A bone named twice is read once by the pose demand, so the carriers join
  // the collision bones as they are.
  const demand = [...collision, ...carriers];
  const partnerAt = partner.prepareBones(demand);
  const onLeft: ReturnType<typeof prepareHumanPartnerClearOnto> =
    prepareHumanPartnerClearOnto("leftArm");
  const onRight: ReturnType<typeof prepareHumanPartnerClearOnto> =
    prepareHumanPartnerClearOnto("rightArm");
  function prepareClearance(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const shown: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      if (
        shown.limbs.leftArm === undefined &&
        shown.limbs.rightArm === undefined
      )
        return shown;
      const now: IAutoMovieResolvedBones = partnerAt(start + t);
      const { clear, rests } = rest(now)();
      return onRight(onLeft(shown, clear, rests), clear, rests);
    };
  }
  function wrap(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...rest } = source;
    return {
      ...rest,
      posture: prepareClearance(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (
              channels: readonly AutoMovieMotionHumanChannel[],
            ) => prepareClearance(preparePosture.call(source, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : { prepare: () => wrap(prepare.call(source)) }),
    };
  }
  return wrap(plan);
}
