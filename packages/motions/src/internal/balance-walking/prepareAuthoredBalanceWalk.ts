import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanBalanceWalk } from "../../templates/activity/exercise/AutoMovieMotionHumanBalanceWalk";
import type { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { prepareBalanceWalk } from "./prepareBalanceWalk";

/** Place local footwork and keyed contacts on the named beam. */
export function prepareAuthoredBalanceWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanBalanceWalk.Params>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const params: AutoMovieMotionHumanBalanceWalk.Params = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: params.phases,
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const on: IAutoMovieMotionFrameTargetRoot = {
    type: "root",
    entity: params.on,
  };
  const support: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> =
    params.type === "footwork"
      ? AutoMovieMotionHumanBase.footwork(context, {
          phases,
          start: "start",
          end: "end",
          on: params.on,
          steps: params.steps.map(({ target, ...step }) => ({
            ...step,
            target: { type: "offset", of: on, transform: target },
          })),
          ...(params.sink === undefined ? {} : { sink: params.sink }),
          ...(params.lift === undefined ? {} : { lift: params.lift }),
        })
      : AutoMovieMotionHumanBase.support(context, {
          phases,
          balance: "free",
          ends: "standing",
          keys: params.keys,
          contacts: params.contacts.map(
            ({ target, ...contact }): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
              ...contact,
              target: { type: "offset", of: on, transform: target },
            }),
          ),
        });
  const pole: string | undefined =
    params.type === "footwork" ? params.pole : undefined;
  return prepareBalanceWalk(context, {
    clocks: [phases],
    parts: [
      clock.warnings === undefined
        ? support
        : { ...support, warnings: [...clock.warnings, ...(support.warnings ?? [])] },
    ],
    groups: [
      pole === undefined
        ? []
        : [
            {
              type: "custodyCarry",
              props: { prop: pole, sides: ["left", "right"], start: "start", end: "end" },
            },
          ],
    ],
    // Keep the stance foot, and a carried pole's grips, through a repeated crossing.
    interrupts: {
      balanceWalk: [
        {
          window: { start: 1, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: pole === undefined ? ["stanceFoot"] : ["stanceFoot", "grip"],
        },
      ],
    } satisfies IAutoMovieMotionHumanPreparedCuts,
    ...(params.type === "footwork" ? { decisive: "footfall1" } : {}),
  });
}
