import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { admitExpectedHumanBase } from "../entry-support/expectHumanBase";
import { prepareStandPart } from "../foot-support/prepareStandPart";

/** Admit the entry and prepare the quiet stance on its actual support. */
export function prepareBaseStand(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IStand<string>,
): ReturnType<typeof prepareStandPart> {
  if (context.entry.base.kind !== "airborne") {
    const stood: ReturnType<typeof admitExpectedHumanBase> = admitExpectedHumanBase(context, "standing");
    if (!stood.success) return stood;
  }
  return prepareStandPart(context, {
    end: props.phases.end,
    ...(props.side === undefined ? {} : { side: props.side }),
    ...(props.sway === undefined ? {} : { sway: props.sway }),
    ...(props.on === undefined ? {} : { on: props.on }),
  });
}
