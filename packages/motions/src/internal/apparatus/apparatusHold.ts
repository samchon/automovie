import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";
import type { ISupport } from "./ISupport";
import { SUPPORT } from "./SUPPORT";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Settle onto two fixed gymnastics contacts and retain them.
 */
export function apparatusHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IHold>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { apparatus, left, right, approach, hold, prefer }: AutoMovieMotionHumanApparatus.IHold =
    context.params;
  const support: ISupport = SUPPORT[apparatus];
  const admitted = readHumanValidation(context, () => AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: HumanMotionBound.above(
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
        length: HumanMotionBound.above("hold", hold, 0, "s"),
        fixed: true,
      },
      { name: "held", length: 0 },
    ],
  }));
  if (!admitted.success) return admitted;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "supported" | "held" | "end"> = admitted.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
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
