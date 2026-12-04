import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { prepareTouchPartnerRest } from "../../internal/partner-contact/prepareTouchPartnerRest";

/* The partner's placed obstacles and the region a hand can rest on. */
export function prepareHumanReachPartnerClearance(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTargetPerson,
) {
  const partner = context.performer(target.subject);
  const bones = partner.body.colliders.bones;
  const read = partner.prepareBones(bones);
  const place = prepareTouchPartnerRest(
    partner.body,
    bones,
    target.region,
    context.body.measure.hand,
  );
  return (t: number): ReturnType<ReturnType<typeof place>> =>
    place(read(context.offset + t))();
}
