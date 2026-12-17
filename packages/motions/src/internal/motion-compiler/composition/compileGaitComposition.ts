import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { stepGait } from "../../step/stepGait";
import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import { compileHumanComposition } from "./compileHumanComposition";

/**
 * Prepare a gait on its own measured duration. An admitted partial gait
 * still owns its closing instant. The clock can contribute later findings.
 *
 * @param policy Fixed action policy for this gait family.
 * @returns A runner with the native gait's exact walk context and inputs.
 */
export function compileGaitComposition(
  policy: IAutoMovieMotionHumanComposition<"travel">["policy"],
): (
  context: Parameters<typeof stepGait>[0],
  request: IAutoMovieMotionHumanStep.IGait,
  binding: Pick<IAutoMovieMotionHumanBinding<"travel">, "interrupts" | "yields">,
) => ReturnType<ReturnType<typeof compileHumanComposition<"travel">>> {
  const prepare: ReturnType<typeof compileHumanComposition<"travel">> = prepareBuiltinMotion<"travel">(
    (): ReturnType<typeof compileHumanComposition<"travel">> =>
      compileHumanComposition<"travel">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [],
        policy,
      }),
  );
  return function activate(
    context: Parameters<typeof stepGait>[0],
    request: IAutoMovieMotionHumanStep.IGait,
    binding: Pick<IAutoMovieMotionHumanBinding<"travel">, "interrupts" | "yields">,
  ): ReturnType<typeof prepare> {
    const gait: ReturnType<typeof stepGait> = stepGait(context, request);
    if (!gait.success && gait.value === null) return { ...gait, value: null };
    const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"travel">> =
      prepareAuthoredHumanPhaseSequenceResult<"travel">(context, {
        phases: [
          { name: "travel", length: gait.value!.end, fixed: true, event: false },
        ],
      });
    if (!clock.success)
      return withContactWarnings({
        ...clock,
        errors: gait.success ? clock.errors : [...gait.errors, ...clock.errors],
      }, gait);
    return prepare(context, {
      clocks: [clock.value],
      parts: [
        clock.warnings === undefined
          ? gait
          : withContactWarnings({ ...gait, warnings: clock.warnings }, gait),
      ],
      get interrupts(): typeof binding.interrupts {
        return binding.interrupts;
      },
      get yields(): typeof binding.yields {
        return binding.yields;
      },
    });
  };
}
