import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPartCustodyPush,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  type AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanCarrier } from "../../templates/carrier/AutoMovieMotionHumanCarrier";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareCarrierPush } from "./prepareCarrierPush";
import { releasedCuts } from "./releasedCuts";
import { retentiveCuts } from "./retentiveCuts";

/**
 * Walk a loaded carrier along one level leg and stop.
 */
export function carrierPush(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: AutoMovieMotionHumanCarrier.IParams = context.params;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entered.success) return entered;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const measured: ReturnType<typeof AutoMovieMotionHumanCustody.measurePush> = AutoMovieMotionHumanCustody.measurePush(
    context,
    params,
  );
  if (!measured.success) return { ...measured, value: null };
  const effort: IAutoMovieMotionHumanCustodyPushed = measured.value;
  const walk: ReturnType<typeof AutoMovieMotionHumanStep.prepareLocomote> =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [params.to],
      speed: effort.speed,
      armSwing: 0,
      ...(params.direction === "pull"
        ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
        : {}),
    });
  const warnings: IAutoMovieMotionError[] = [
    ...(entered.warnings ?? []),
    ...(planted.warnings ?? []),
    ...(measured.warnings ?? []),
    ...(walk.warnings ?? []),
  ];
  if (walk.value === null) return { ...noHumanMotionValue(walk), warnings };
  const path: typeof walk.value = walk.value;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "roll" | "stop" | "release" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "roll", length: path.end, fixed: true },
        { name: "stop", length: params.settle ?? 0, fixed: true },
      ],
      names: params.retain ? {} : { end: "release" },
    },
  );
  if (!timing.success) return withContactWarnings({ ...timing, errors: walk.success ? timing.errors : [...walk.errors, ...timing.errors] }, { warnings });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "roll" | "stop" | "release" | "end"
  > = timing.value;
  const placed: ReturnType<typeof path.place> = path.place({
    phases,
    start: "roll",
    end: "stop",
  });
  warnings.push(...(timing.warnings ?? []), ...(placed.warnings ?? []));
  const support: typeof placed = walk.success
    ? { ...placed, warnings }
    : {
        ...walk,
        warnings,
        value: placed.value,
        errors: [...walk.errors, ...(placed.success ? [] : placed.errors)],
      };
  return prepareHumanSupportedAction(context, phases, support, (
    base: IAutoMovieMotionHumanPreparedPart,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
    // The push layers over slot zero and samples the carrier frame only once reached.
    prepareCarrierPush(context, {
      clocks: [phases],
      parts: [base],
      operands: [{
        type: "custodyPush",
        get props(): IAutoMovieMotionHumanPartCustodyPush<"start" | "roll" | "stop" | "release" | "end">["props"] {
          return {
            carrier: params.carrier,
            handles: params.handles,
            direction: params.direction,
            resistance: params.resistance,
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
          };
        },
      }],
      interrupts: params.retain ? retentiveCuts : releasedCuts,
    }));
}
