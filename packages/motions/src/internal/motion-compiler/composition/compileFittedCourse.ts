import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import type { IFittedCourse } from "./IFittedCourse";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Publish the clock and base together, including the playable part of a refused course. */
export function compileFittedCourse<Request>(
  fit: (
    context: IAutoMovieMotionHumanActionContext,
    request: Request,
  ) => IAutoMovieResult<IFittedCourse, IAutoMovieMotionError, IFittedCourse | null>,
): (
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: Request,
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]> {
  return (
    compose: IHumanCompositionPlan<string, never>["prepare"],
    context: IAutoMovieMotionHumanActionContext,
    request: Request,
    cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
  ): ReturnType<typeof compose> => {
    const course: ReturnType<typeof fit> = fit(context, request);
    if (course.value === null) return noHumanMotionValue(course);
    const { phases, base }: typeof course.value = course.value;
    return compose(context, {
      clocks: [phases],
      parts: [{ ...course, value: base }],
      ...cuts,
    });
  };
}
