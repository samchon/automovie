import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../../part-composition/joinHumanParts";
import { prepareHumanOverHeadBrace } from "../../prepared-track-sampling/prepareHumanOverHeadBrace";
import type { IHumanNeckLoopCourse } from "./IHumanNeckLoopCourse";
import { prepareHumanNeckLoopCourse as course } from "./prepareHumanNeckLoopCourse";
import { prepareNeckLoopBearing } from "./prepareNeckLoopBearing";

/** Carry the ring on a fixed, certified course and transfer it to the wearer. */
export function prepareHumanReachNeckLoop<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const lifted: number = props.phases.time(props.times.lifted);
  const placed: number = props.phases.time(props.times.placed);
  const release: number = props.phases.time(props.times.release);
  if (
    lifted <= 0 ||
      placed <= lifted ||
      release < placed ||
      release > props.phases.end
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: "times",
      value: [lifted, placed, release],
      reason: "the loop must lift, descend, then release within the action",
      fix: "give separate times for the lift and descent and a release after placement",
    });
  return course<IAutoMovieMotionHumanPreparedPart>(context, props, fit);

  function fit(
    route: IHumanNeckLoopCourse,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const bearing: ReturnType<typeof prepareNeckLoopBearing> = prepareNeckLoopBearing(
      context,
      props,
      route,
      { lifted, placed, release },
      props.phases.end,
    );
    if (!bearing.success) return bearing;
    const warnings: IAutoMovieMotionError[] = [...(bearing.warnings ?? [])];
    const braced: ReturnType<typeof prepareHumanOverHeadBrace> | undefined = route.bothHeld
      ? undefined
      : prepareHumanOverHeadBrace(
          context,
          route.other,
          route.path.frames[1]!,
          lifted,
          bearing.value.part,
        );
    warnings.push(...(braced?.warnings ?? []));
    if (braced?.success === false) return { ...braced, warnings };
    const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      ...(braced === undefined ? [] : [braced.value]),
      bearing.value.part,
      prepareHumanPart({
        events: [
          { name: "lifted", time: lifted },
          ...(bearing.value.assistRelease !== undefined
            ? [{ name: "assistRelease", time: bearing.value.assistRelease }]
            : []),
          { name: "placed", time: placed },
          { name: "release", time: release },
        ],
        wears: [{
          prop: props.prop,
          bone: route.seat,
          start: release / props.phases.end,
          wearer: props.partner,
        }],
      }),
    ]);
    return warnings.length === 0
      ? { success: true, value }
      : { success: true, value, warnings };
  }
}
