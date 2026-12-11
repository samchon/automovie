import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanMovingSupport } from "../../carrier/AutoMovieMotionHumanMovingSupport";
import { TRANSFER_CUTS } from "./TRANSFER_CUTS";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Step onto or off a moving deck while remaining upright.
 */
export function movingSupportSupportTransfer(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMovingSupport.ITransfer>,
): IAutoMovieMotionHumanPrepared {
  const { approach, transfer, settle, ...destinations }: AutoMovieMotionHumanMovingSupport.ITransfer =
    context.params;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: approach, fixed: true, event: false },
      { name: "lead", length: transfer, fixed: true, event: false },
      {
        name: "boarded",
        length: HumanMotionBound.above(
          "settle",
          settle,
          0,
          "s",
        ),
        fixed: true,
        event: false,
      },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.board(context, {
      ...destinations,
      phases,
      start: "lift",
      time: "lead",
      end: "boarded",
    });
  const landed: readonly IAutoMovieMotionHumanPreparedContact[] =
    base.contacts.filter(({ kind, end }) => kind === "plant" && end === 1);
  const left: IAutoMovieMotionHumanPreparedContact["support"] | undefined =
    landed.find(({ part }) => part === "leftFoot")?.support;
  const right: IAutoMovieMotionHumanPreparedContact["support"] | undefined =
    landed.find(({ part }) => part === "rightFoot")?.support;
  const riding: boolean =
    left?.kind === "prop" &&
    right?.kind === "prop" &&
    left.subject === right.subject &&
    context.entry.holds.left === undefined &&
    context.entry.holds.right === undefined;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
    decisive: "boarded",
    family: "supportTransfer",
    interrupts: riding ? TRANSFER_CUTS : {},
  });
}
