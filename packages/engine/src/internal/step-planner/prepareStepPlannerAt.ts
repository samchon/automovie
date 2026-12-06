import type { IAutoMovieStepPlanner } from "@automovie/interface";
import type { IStepPlannerSchedule } from "./IStepPlannerSchedule";
import { prepareStepPlannerSwing } from "./prepareStepPlannerSwing";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

export function prepareStepPlannerAt(
  plan: IStepPlannerSchedule,
  bone: string,
): (t: number) => IAutoMovieStepPlanner.IState {
  const limb: number = plan.bones.indexOf(bone);
  if (limb < 0) throw new Error("Unknown support");
  const list: readonly IAutoMovieStepPlanner.IStep[] = plan.segments[limb]!;
  const initial: IAutoMovieStepPlanner.IPlacement = plan.initial[limb]!;
  const started: (t: number) => number =
    prepareFirstAfter(
      list.length,
      (index): number => list[index]!.start,
    );
  const swings: readonly ((
    ratio: number,
  ) => IAutoMovieStepPlanner.IPlacement)[] = list.map((step) =>
    prepareStepPlannerSwing(step.from, step.to, plan.height, plan.peakPitch),
  );
  return (t) => {
    const index: number = started(t) - 1;
    const step: IAutoMovieStepPlanner.IStep | undefined = list[index];
    if (!step)
      return {
        phase: "planted",
        placement: structuredClone(initial),
        ratio: 0,
      };
    if (t >= step.end)
      return {
        phase: "planted",
        placement: structuredClone(step.to),
        ratio: 1,
      };
    const ratio: number = (t - step.start) / (step.end - step.start);
    return {
      phase: step.kind,
      placement:
        step.kind === "reserved"
          ? structuredClone(step.from)
          : swings[index]!(ratio),
      ratio: ratio,
      step: structuredClone(step),
    };
  };
}
