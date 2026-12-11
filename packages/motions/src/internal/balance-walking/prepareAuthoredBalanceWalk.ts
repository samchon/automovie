import type {
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanBalanceWalk } from "../../exercise/AutoMovieMotionHumanBalanceWalk";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Place local footwork and keyed contacts on the named beam. */
export function prepareAuthoredBalanceWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanBalanceWalk.Params>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const params: AutoMovieMotionHumanBalanceWalk.Params = context.params;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, { phases: params.phases });
  const on: IAutoMovieMotionFrameTargetRoot = {
    type: "root",
    entity: params.on,
  };
  const support =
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
  return prepareHumanSupportedAction(context, phases, support, (base) => AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts:
      pole === undefined
        ? []
        : [
            AutoMovieMotionHumanCustody.carry(context, {
              phases,
              prop: pole,
              sides: ["left", "right"],
              start: "start",
              end: "end",
            }),
          ],
    interrupts: {
      balanceWalk: [
        {
          window: { start: 1, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: pole === undefined ? ["stanceFoot"] : ["stanceFoot", "grip"],
        },
      ],
    },
    ...(params.type === "footwork" ? { decisive: "footfall1" } : {}),
  }));
}
