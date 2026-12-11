import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanCarrier } from "../../carrier/AutoMovieMotionHumanCarrier";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { releasedCuts } from "./releasedCuts";
import { retentiveCuts } from "./retentiveCuts";

/**
 * Walk a loaded carrier along one level leg and stop.
 */
export function carrierPush(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IParams>,
): IAutoMovieMotionHumanPrepared {
  const params: AutoMovieMotionHumanCarrier.IParams = context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const effort: IAutoMovieMotionHumanCustodyPushed =
    requireHumanValidation(
      AutoMovieMotionHumanCustody.measurePush(context, params),
    );
  const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [params.to],
      speed: effort.speed,
      armSwing: 0,
      ...(params.direction === "pull"
        ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
        : {}),
    });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "roll" | "stop" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "roll", length: walk.end, fixed: true },
      { name: "stop", length: params.settle ?? 0, fixed: true },
    ],
    names: params.retain ? {} : { end: "release" },
  });
  const base: IAutoMovieMotionHumanPreparedPart = walk.place({
    phases,
    start: "roll",
    end: "stop",
  });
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [carrier],
    decisive: "stop",
    family: "pushCarrier",
    interrupts: params.retain ? retentiveCuts : releasedCuts,
  });
}
