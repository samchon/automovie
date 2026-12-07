import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSlot,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/** Prepare a site claim on the action clock without writing pose. */
export function prepareHumanSlotClaim(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSlot.IClaim<string>,
): IAutoMovieMotionHumanPreparedPart {
  const holder: IAutoMovieMotionSlot.IHolder =
    props.side === undefined
      ? { entity: context.subject }
      : {
          entity: context.subject,
          effector: props.side === "left" ? "leftHand" : "rightHand",
        };
  const claimed: IAutoMovieMotionSlot.IClaim = {
    entity: props.entity,
    site: props.site,
    role: props.role,
    holder,
    start: props.phases.time(props.start),
    end: props.end === "after" ? Infinity : props.phases.time(props.end),
  };
  return prepareHumanPart({ claims: [claimed] });
}
