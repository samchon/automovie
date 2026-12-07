import type { IAutoMovieMotionHumanPour } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IFlow } from "./IFlow";
import { volumes } from "./volumes";

/**
 * Prepare the liquid balance of a pour instance's plan: the volume left in
 * each vessel and what overflowed, the transfer spread evenly from `flowStart`
 * to `flowEnd` and clamped outside them. The two instants come from the
 * instance's own clock, so it follows the instance's tempo.
 * Parameter params: The authored amounts the pour was planned with.
 * Parameter end: The pour instance's end, seconds.
 * Parameter flowing: The seconds of its `flowStart` and `flowEnd` from the
 * plan's start, when it has them.
 * Returns: The balance at a time from the plan's start: millilitres in both
 * vessels and the cumulative overflow.
 * When a volume is out of range, or the flow instants are missing or out of
 * order at the time read.
 */
export function preparePourLiquid(
  params: IAutoMovieMotionHumanPour.IParams,
  end: number,
  flowing: IFlow | undefined,
): (t: number) => IAutoMovieMotionHumanPour.ILiquid {
  volumes(params);
  const flow: IFlow | undefined =
    end <= 0 ||
    flowing === undefined ||
    flowing.start < 0 ||
    flowing.end <= flowing.start ||
    flowing.end > end
      ? undefined
      : flowing;
  const room: number = params.capacityMl - params.targetMl;
  return (t: number): IAutoMovieMotionHumanPour.ILiquid => {
    if (flow === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "time",
        value: t,
        reason: "liquid sampling needs ordered flow events from a pour plan",
        fix: "give action-relative seconds and the corresponding pour plan",
      });
    const amount: number =
      params.transferMl *
      Math.max(0, Math.min(1, (t - flow.start) / (flow.end - flow.start)));
    const caught: number = Math.min(amount, room);
    return {
      sourceMl: params.sourceMl - amount,
      targetMl: params.targetMl + caught,
      spillMl: amount - caught,
    };
  };
}
