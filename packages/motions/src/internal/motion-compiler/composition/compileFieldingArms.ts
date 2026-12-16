import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { IBaseballStance } from "../../baseball/IBaseballStance";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { compileHumanPart } from "./compileHumanPart";

/** Layer the second hand on the admitted glove and its supporting body changes. */
export const compileFieldingArms = () => {
  type Instant = "start" | "set" | "ready" | "relax" | "end";
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let reach: ReturnType<typeof compileHumanPart<Instant>> | undefined;
  return function activate(
    stance: IBaseballStance,
    glove: IAutoMovieMotionHumanEffectorGoal,
    bare: IAutoMovieMotionHumanEffectorGoal,
  ): Outcome[] {
    const { phases, lowered, decisive, gloved, returnsUpright }: IBaseballStance = stance;
    reach ??= compileHumanPart<Instant>({ type: "input", operation: "reachArm", index: 0 });
    const first: Outcome = reach(lowered, phases, {
      operands: [{ type: "reachArm", props: {
        side: gloved,
        stages: [{ type: "goal", goal: glove, start: decisive, end: "relax" }],
        start: "set",
        ...(returnsUpright ? { back: "end" as const } : {}),
        shape: "flat",
      } }],
    }, undefined, [])!;
    if ("success" in first && !first.success) return [first];
    const over: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(lowered, [
      "success" in first ? first.value : first,
    ]);
    let goal: IAutoMovieMotionHumanEffectorGoal = bare;
    // A stationary glove can be held to the half-open end. Resolve its
    // palm at the first held instant, keeping the live target on refusal.
    if (!stance.catcher && !returnsUpright) {
      const palm: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
        prepareReferenceFrameAt(over, { target: bare.target })(phases.time(decisive));
      if (palm.success)
        goal = { ...bare, target: { type: "world", transform: palm.value }, track: "frozen" };
    }
    const second: Outcome = reach(over, phases, {
      operands: [{ type: "reachArm", props: {
        side: stance.throwing,
        stages: [{ type: "goal", goal, start: decisive, end: "relax" }],
        start: "set",
        ...(returnsUpright ? { back: "end" as const } : {}),
        shape: stance.catcher ? "fist" : "flat",
      } }],
    }, undefined, [])!;
    return [first, second];
  };
};
