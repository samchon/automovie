import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { BRACE_HELD } from "./BRACE_HELD";
import { BRACE_SECONDS } from "./BRACE_SECONDS";
import { BRACE_SET } from "./BRACE_SET";

/**
 * Set a lowered, staggered stance with the palms raised toward an expected force.
 */
export function everydayBrace(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBrace.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return AutoMovieMotionHumanPhases.preparePaced(context, prepare);

  function prepare(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBrace.IParams>,
    scale: (seconds: number) => number,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const { kind, hold = BRACE_SECONDS }: IAutoMovieMotionHumanBrace.IParams = context.params;
    const opening: number = scale(BRACE_SET);
    const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"prepare" | "set">> = AutoMovieMotionHumanPhases.sequenceResult(
      context,
      {
        phases: [
          { name: "prepare", length: opening, fixed: true, event: false },
          {
            name: "set",
            length: AutoMovieMotionHumanPhases.fit(hold, opening, BRACE_HELD).remaining,
            fixed: true,
          },
        ],
      },
    );
    if (!timed.success) return timed;
    const phases: IAutoMovieMotionHumanPhases<"start" | "prepare" | "set" | "end"> = timed.value;
    const prepared: ReturnType<typeof prepareHumanBaseOnly> = prepareHumanBaseOnly<"prepare" | "set">(context, {
      clocks: [phases],
      parts: [
        AutoMovieMotionHumanBase.brace(
          context,
          { phases, time: "set", ...(kind === undefined ? {} : { kind }) },
          context.params,
        ),
      ],
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return {
          any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
          stand: [
            {
              window: { start: 0, end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("deliberate"),
            },
          ],
        };
      },
    });
    const warnings: readonly IAutoMovieMotionError[] = [
      ...(timed.warnings ?? []),
      ...(prepared.warnings ?? []),
    ];
    return warnings.length === 0 ? prepared : { ...prepared, warnings };
  }
}
