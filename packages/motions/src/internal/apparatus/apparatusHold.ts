import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISupport } from "./ISupport";
import { SUPPORT } from "./SUPPORT";

/**
 * Settle onto two fixed gymnastics contacts and retain them.
 */
export function apparatusHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IHold>,
): IAutoMovieMotionHumanPrepared {
  const { apparatus, left, right, approach, hold, prefer }: AutoMovieMotionHumanApparatus.IHold =
    context.params;
  const support: ISupport = SUPPORT[apparatus];
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "supported" | "held" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        event: false,
        fixed: true,
      },
      {
        name: "supported",
        length: AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s"),
        fixed: true,
      },
      { name: "held", length: 0 },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.hang(context, {
      phases,
      stances: [
        {
          time: "supported",
          holds: [
            {
              effector: { type: support.effector, side: "left" },
              target: left,
              kind: support.kind,
            },
            {
              effector: { type: support.effector, side: "right" },
              target: right,
              kind: support.kind,
            },
          ],
          ...(prefer === undefined ? {} : { prefer }),
        },
      ],
    }),
    parts: [],
    interrupts: support.interrupts,
    decisive: "supported",
  });
}
