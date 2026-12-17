import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanVariation,
} from "../../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { prepareAuthoredHumanTrunkLean } from "../../../trunk-authoring/prepareAuthoredHumanTrunkLean";
import type { ContactResponseInstant } from "../ContactResponseInstant";
import { LEAN } from "./LEAN";
import { SHIFT } from "./SHIFT";

/**
 * The trunk's give: the body above the hips tilted about the hip joints and
 * the hips carried away from the contact (toward it for a pull), or back
 * from a contact ahead when none is named.
 */
export function trunk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
  phases: IAutoMovieMotionHumanPhases<ContactResponseInstant>,
  window: { start: "start"; end: "end"; rise: number; fall: number },
  contact: IAutoMovieMotionFrameTarget | undefined,
  pull: boolean,
  intensity: number,
): IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
  const lean: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: LEAN });
  const shift: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SHIFT });
  return [
    prepareHumanPart({
      variations: [lean.use, shift.use],
    }),
    prepareAuthoredHumanTrunkLean(context, {
      phases,
      ...window,
      toward:
        contact === undefined
          ? { type: "heading", azimuth: pull ? 0 : 180 }
          : { type: "target", target: contact, away: !pull },
      angle: lean.value * intensity,
      share: "hips",
      shift: shift.value * context.body.measure.stature * intensity,
    }, pull && context.params.target?.kind === "person" ? context.params.target.subject : undefined),
  ];
}
