import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { prepareMotionIntervalLinear } from "../../compose/internal/prepareMotionIntervalLinear";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { StrikingAdvance } from "../../striking/internal/StrikingAdvance";
import { prepareStepFootwork } from "./prepareStepFootwork";

/**
 * Preserve the lift, carry and lowering from StrikingAdvance.ts (eb9a001ca), with the
 * lead foot's travel and instants supplied directly by the caller.
 */
export function prepareStepLunge<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  { phases, side, travel, start, time, back }: IAutoMovieMotionHumanStep.ILunge<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  prepareStepFootwork.admitStepGround(context);
  AutoMovieMotionHumanRefusal.Bound.above("travel", travel, 0, "m");
  const liftAt: number = phases.time(start);
  const land: number = phases.time(time);
  AutoMovieMotionHumanRefusal.Bound.above("time", land, liftAt, "s");
  const out: (t: number) => number = phases.ratio(start, time);
  const events: IAutoMovieMotionEvent[] = [
    { name: start, time: liftAt },
    { name: time, time: land },
  ];
  const required: number[] = [0, liftAt, land];
  const swings: { start: number; end: number }[] = [{ start: liftAt, end: land }];
  let returnProgress: (t: number) => number = (): number => 0;
  if (back !== undefined) {
    const returned: number = phases.time(back);
    AutoMovieMotionHumanRefusal.Bound.above("back", returned, land, "s");
    const returnLift: number = Math.max(land, returned - (land - liftAt));
    const linear: (t: number) => number = prepareMotionIntervalLinear(returnLift, returned);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    returnProgress = (t: number): number => share(linear(t));
    required.push(returnLift, returned);
    swings.push({ start: returnLift, end: returned });
    events.push({ name: back, time: returned });
  }
  required.push(phases.end);
  const stand: ReturnType<typeof StrikingAdvance.prepareStood> =
    StrikingAdvance.prepareStood(context, side, humanFrameForward(context.entry.posture.yaw));
  const lift: number = 0.02 * context.body.measure.stature;
  return prepareStepFootwork.prepare(context, {
    end: phases.end,
    required,
    side,
    axis: "travel",
    value: travel,
    events,
    swings,
    read: (t: number): IAutoMovieMotionHumanPosture => {
      const going: number = out(t);
      const coming: number = returnProgress(t);
      const u: number = going < 1 ? going : coming;
      const swinging: boolean = swings.some(({ start, end }): boolean => start < t && t < end);
      return stand(travel * (going - coming), swinging ? 4 * lift * u * (1 - u) : null);
    },
  });
}
