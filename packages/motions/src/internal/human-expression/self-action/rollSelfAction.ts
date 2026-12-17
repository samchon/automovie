import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { RECOVERY_CUTS } from "../RECOVERY_CUTS";
import { ROLL_BONES } from "../ROLL_BONES";
import { ROLL_PLAN } from "./ROLL_PLAN";
import type { SelfInstant } from "./SelfInstant";

export function rollSelfAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  kind: "neckRoll" | "shoulderRoll",
  manner: IAutoMovieMotionManner | undefined,
  count: number,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<
    Exclude<SelfInstant, "start" | "end">
  >> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    ...(manner === undefined ? {} : { manner }),
    phases: [
      { name: "prepare", length: 0.4, event: false },
      { name: "strokeStart", length: count },
      { name: "strokeEnd", length: 0.15, still: true },
      { name: "recover", length: 0.4 },
    ],
  });
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<SelfInstant> = timed.value;
  const orbit: ReturnType<typeof AutoMovieMotionHumanRepeat.jointOrbit> = AutoMovieMotionHumanRepeat.jointOrbit(
    {
      bones: ROLL_BONES[kind],
      flexion: 0.25,
      abduction: 0.25,
    },
  );
  if (!orbit.success) return withContactWarnings(orbit, timed);
  return withContactWarnings(
    ROLL_PLAN(context, {
      clocks: [phases],
      operands: [
        {
          type: "of",
          props: {
            count,
            start: "strokeStart",
            end: "strokeEnd",
            events: "rollPeak",
            stroke: orbit.value,
          },
        },
      ],
      interrupts: RECOVERY_CUTS,
    }),
    timed,
    orbit,
  );
}
