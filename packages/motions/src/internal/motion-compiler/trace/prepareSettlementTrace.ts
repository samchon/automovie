import type { IAutoMovieMotionError } from "@automovie/interface";

import type { IMotionAddress } from "../IMotionAddress";
import type { IMotionExecution } from "./IMotionExecution";
import type { IMotionSettlementBinding } from "./IMotionSettlementBinding";
import type { IMotionSettlementReport } from "./IMotionSettlementReport";
import type { MotionSettlementCause } from "./MotionSettlementCause";
import { observeMotionTrace } from "./observeMotionTrace";

/**
 * Explain settlement from located findings without inspecting the context.
 * Warning times come from the existing inclusive window test. Error ordinals
 * refer to the mapped result in its original order, after warning publication.
 */
export function prepareSettlementTrace(
  { trace, address, slot, generation, nextSettlement, causes }: IMotionSettlementBinding,
  start: number,
  end: number,
): (
  skipped: boolean,
  settlementCause?: MotionSettlementCause,
) => IMotionSettlementReport {
  const interval: readonly [number, number] = [start, end];
  let attempt: number = 0;
  return (
    skipped: boolean,
    settlementCause?: MotionSettlementCause,
  ): IMotionSettlementReport => {
    const execution: IMotionAddress = {
      ...address,
      stage: "settlement",
      placementAttempt: address.attempt,
      attempt: nextSettlement?.() ?? attempt++,
    };
    const result: IMotionExecution = { execution, slot, generation, interval };
    if (skipped)
      observeMotionTrace(trace, {
        type: "eliminated", source: { root: address.root, path: address.path },
        stage: "settlement", slot, execution, reason: "guard", interval, generation,
      });
    else observeMotionTrace(trace, {
      ...result, type: "retained", reason: "demand",
      ...(settlementCause === undefined ? {} : { settlementCause }),
    });
    let ordinal: number = 0;
    let sourceOrdinal: number = 0;
    return {
      published(time: number | undefined): void {
        observeMotionTrace(trace, {
          ...result, type: "published", severity: "warning",
          ordinal: ordinal++, sourceOrdinal: sourceOrdinal++,
          ...(time === undefined ? {} : { filmTime: time }),
        });
      },
      filtered(time: number): void {
        observeMotionTrace(trace, { ...result, type: "filtered", ordinal: sourceOrdinal++, filmTime: time, interval });
      },
      errors(
        errors: readonly IAutoMovieMotionError[],
        previewDuration?: number,
      ): void {
        const previewEnd: number | undefined = previewDuration !== undefined &&
          Number.isFinite(previewDuration) && previewDuration > 0 && end > start
          ? Math.min(end, start + previewDuration)
          : undefined;
        for (const error of errors) {
          const dropped: IAutoMovieMotionError.IDroppedAction | undefined =
            Object.getOwnPropertyDescriptor(error, "causedBy")?.value;
          const cause: number | undefined = dropped && causes?.get(dropped);
          observeMotionTrace(trace, {
            ...result, type: "published", severity: "error",
            ordinal: ordinal++, sourceOrdinal: sourceOrdinal++,
            ...(previewEnd === undefined ? {} : { previewEnd }),
            ...(dropped && { causedBy: dropped }),
            ...(cause === undefined ? {} : { cause }),
          });
        }
      },
    };
  };
}
