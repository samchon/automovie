import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanBalanceWalk } from "../../templates/activity/exercise/AutoMovieMotionHumanBalanceWalk";
import { performLayered } from "../layered-action/performLayered";

/** Step along a beam or line, or correct the stance on it, with any held pole. */
export function lineWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanBalanceWalk.Params>,
): ReturnType<typeof performLayered> {
  const { params } = context;
  const stepping: boolean = params.type === "footwork";
  const pole: string | undefined =
    params.type === "footwork" ? params.pole : undefined;
  return performLayered<string>(context, {
    timing: { phases: params.phases },
    body: [support()],
    limbs:
      pole === undefined
        ? []
        : [
            AutoMovieMotionHumanCustody.prepareCarry<string>({
              prop: pole,
              sides: ["left", "right"],
              start: "start",
              end: "end",
            }),
          ],
    decisive: stepping ? "footfall1" : undefined,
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
  });

  function support(): IAutoMovieMotionHumanOperand<string> {
    return params.type === "footwork"
      ? AutoMovieMotionHumanBase.footwork<string>({
          start: "start",
          end: "end",
          on: params.on,
          steps: params.steps.map(({ target, ...step }) => ({
            ...step,
            target: placed(target),
          })),
          sink: params.sink,
          lift: params.lift,
        })
      : AutoMovieMotionHumanBase.support<string>({
          contacts: params.contacts.map(({ target, ...contact }) => ({
            ...contact,
            target: placed(target),
          })),
          keys: params.keys,
          balance: "free",
          ends: "standing",
        });
  }

  /** A place in the beam's or line's own frame. */
  function placed(
    transform: IAutoMovieRigidTransform,
  ): IAutoMovieMotionFrameTargetOffset {
    return {
      type: "offset",
      of: { type: "root", entity: params.on },
      transform,
    };
  }
}
