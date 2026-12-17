import type {
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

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
  const support: IAutoMovieMotionHumanOperand<string> =
    params.type === "footwork"
      ? {
          type: "footwork",
          props: {
            start: "start",
            end: "end",
            on: params.on,
            steps: params.steps.map(({ target, ...step }) => ({
              ...step,
              target: { type: "offset", of: on, transform: target },
            })),
            ...(params.sink === undefined ? {} : { sink: params.sink }),
            ...(params.lift === undefined ? {} : { lift: params.lift }),
          },
        }
      : {
          type: "support",
          props: {
            balance: "free",
            ends: "standing",
            keys: params.keys,
            contacts: params.contacts.map(
              (
                { target, ...contact },
              ): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
                ...contact,
                target: { type: "offset", of: on, transform: target },
              }),
            ),
          },
        };
  const pole: string | undefined =
    params.type === "footwork" ? params.pole : undefined;
  const prepared: ReturnType<typeof prepareHumanSupportedAction> = prepareBalanceWalk[params.type === "footwork" ? "footwork" : "support"](context, {
    clocks: [phases],
    operands: [support],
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
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
