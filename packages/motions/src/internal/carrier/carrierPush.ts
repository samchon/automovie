import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanCarrier } from "../../carrier/AutoMovieMotionHumanCarrier";
import { releasedCuts } from "./releasedCuts";
import { retentiveCuts } from "./retentiveCuts";

/**
 * Walk a loaded carrier along one level leg and stop.
 */
export function carrierPush(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: AutoMovieMotionHumanCarrier.IParams = context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const measured = AutoMovieMotionHumanCustody.measurePush(context, params);
  if (!measured.success) return { ...measured, value: null };
  const effort: IAutoMovieMotionHumanCustodyPushed = measured.value;
  const walk = AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [params.to],
      speed: effort.speed,
      armSwing: 0,
      ...(params.direction === "pull"
        ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
        : {}),
    });
  const warnings: IAutoMovieMotionError[] = [...(measured.warnings ?? []), ...(walk.warnings ?? [])];
  if (!walk.success) return { ...walk, value: null, warnings };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "roll" | "stop" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "roll", length: walk.value.end, fixed: true },
      { name: "stop", length: params.settle ?? 0, fixed: true },
    ],
    names: params.retain ? {} : { end: "release" },
  });
  const placed = walk.value.place({
    phases,
    start: "roll",
    end: "stop",
  });
  warnings.push(...(placed.warnings ?? []));
  if (!placed.success) return { ...placed, value: null, warnings };
  const base: IAutoMovieMotionHumanPreparedPart = placed.value;
  const carrier: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.push(
      AutoMovieMotionHumanAuthoring.over(context, [base]),
      {
        carrier: params.carrier,
        handles: params.handles,
        direction: params.direction,
        resistance: params.resistance,
        phases,
        start: "roll",
        end: "stop",
        path: [
          {
            time: "roll",
            pose: context.prop(params.carrier).frame(context.offset),
          },
          { time: "stop", pose: params.arrival },
        ],
        ...(params.retain ? {} : { release: "release" }),
      },
    );
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [carrier],
    decisive: "stop",
    family: "pushCarrier",
    interrupts: params.retain ? retentiveCuts : releasedCuts,
  });
  return { success: true, value, warnings };
}
