import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import type { compilePainClutch } from "./compilePainClutch";
import { bindBySide } from "../layered-action/bindBySide";
import { PAIN_PROGRAMS } from "./PAIN_PROGRAMS";
import { preparePainContact } from "./preparePainContact";

/** Guard a sore area and clutch it with the named hand, or the dominant one, for the hold. */
export function planHumanPainClutch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IPainClutch>,
): ReturnType<ReturnType<typeof compilePainClutch>> {
  const { site, hand, hold }: AutoMovieMotionHumanExpression.IPainClutch =
    context.params;
  return PAIN_PROGRAMS[site](
    context,
    bindBySide<"prepare" | "clutch" | "unwind">(
      hand ?? { type: "dominant", limb: "hand" },
      (side: AutoMovieHumanSide) => ({
        ...(hold === undefined ? {} : { lengths: { clutch: hold } }),
        groups: [[preparePainContact(site, side)]],
      }),
    ),
  );
}
