import type { AutoMovieCoreSchedule } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieScheduleCallbackError,
  IAutoMovieScheduleSite,
} from "@automovie/interface";

import type { IMotionAddress } from "../IMotionAddress";
import type { IMotionCallbackFrame } from "./IMotionCallbackFrame";
import type { IMotionScheduleBinding } from "./IMotionScheduleBinding";
import type { IMotionScheduleTrace } from "./IMotionScheduleTrace";
import type { IMotionSettlementBinding } from "./IMotionSettlementBinding";
import { observeMotionTrace } from "./observeMotionTrace";

/**
 * Attribute callbacks to authored slots in one resolution pass. Demands can
 * finish before the parent. An explicit dropped action links a refusal to its
 * producer even when another independent refusal intervenes.
 */
export function prepareScheduleTrace(
  { trace, root, generation, pass = 0 }: IMotionScheduleBinding,
): IMotionScheduleTrace {
  const stack: IMotionCallbackFrame[] = [];
  const attempts: Map<number, number> = new Map();
  const causes: Map<IAutoMovieMotionError.IDroppedAction, number> = new Map();
  let ordinal: number = 0;

  function bind(slot: number, placement: boolean): IMotionSettlementBinding {
    const previous: number | undefined = attempts.get(slot);
    const attempt: number = placement ? (previous ?? -1) + 1 : (previous ?? 0);
    if (placement) attempts.set(slot, attempt);
    const caller: IMotionSettlementBinding | undefined = stack.at(-1)?.binding;
    const address: IMotionAddress = {
      root,
      path: [slot],
      iterations: [],
      stage: "placement",
      pass,
      attempt,
      consumer: caller?.slot ?? slot,
      ...(caller && { callerAttempt: caller.address.attempt }),
    };
    let settlement: number = 0;
    return {
      trace,
      address,
      slot,
      generation,
      causes,
      nextSettlement: () => settlement++,
    };
  }

  function publish(
    binding: IMotionSettlementBinding,
    axis: IAutoMovieScheduleCallbackError["axis"] | "resolution",
    start: number,
    cause?: IAutoMovieMotionError.IDroppedAction,
    dropped?: IAutoMovieMotionError.IDroppedAction,
  ): void {
    const earlier: number | undefined = cause && causes.get(cause);
    if (dropped !== undefined && !causes.has(dropped) && cause === undefined)
      causes.set(dropped, ordinal);
    observeMotionTrace(trace, {
      type: "refused",
      execution: binding.address,
      slot: binding.slot,
      generation,
      ordinal: ordinal++,
      axis,
      start,
      ...(earlier === undefined ? {} : { cause: earlier }),
    });
  }

  function current(): IMotionSettlementBinding {
    return stack[stack.length - 1]!.binding;
  }

  function refused(
    cause?: IAutoMovieMotionError.IDroppedAction,
    dropped?: IAutoMovieMotionError.IDroppedAction,
  ): void {
    const frame: IMotionCallbackFrame = stack[stack.length - 1]!;
    if (frame.failed) return;
    frame.failed = true;
    publish(frame.binding, frame.axis, frame.site.start, cause, dropped);
  }

  const callback: AutoMovieCoreSchedule.CallbackObserver = (
    axis,
    site,
    phase,
  ): void => {
    if (phase === "enter") {
      stack.push({
        binding: bind(site.slot, axis === "timing"),
        axis,
        site,
        failed: false,
      });
      return;
    }
    const frame: IMotionCallbackFrame = stack.pop()!;
    if (frame.failed) return;
    if (phase === "throw" || phase === "failure")
      publish(frame.binding, axis, site.start);
    else if (axis === "timing")
      observeMotionTrace(trace, {
        type: "retained", execution: frame.binding.address, slot: site.slot, generation, reason: "demand",
      });
  };

  function final(site: IAutoMovieScheduleSite): void {
    publish(bind(site.slot, false), "resolution", site.start);
  }

  return { callback, current, refused, final };
}
