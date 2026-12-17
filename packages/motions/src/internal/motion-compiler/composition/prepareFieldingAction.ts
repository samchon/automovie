import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IBaseballStance } from "../../baseball/IBaseballStance";
import type { planBaseballGrounder } from "../../baseball/planBaseballGrounder";
import { interceptTake } from "../../intercept/interceptTake";
import { interceptTakeGloved } from "../../intercept/interceptTakeGloved";
import { prepareHumanReachIntercept } from "../../reach-placement/prepareHumanReachIntercept";
import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import { compileHumanComposition } from "./compileHumanComposition";
import { prepareFieldingArms } from "./prepareFieldingArms";

/** Select one fielding continuation after the stance and publish on the same clock. */
export const prepareFieldingAction = (() => {
  type Phase = "set" | "ready" | "relax";
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  type Active = { stance: IBaseballStance; interrupts: IAutoMovieMotionHumanPreparedCuts };
  type Grounder = ReturnType<typeof planBaseballGrounder>;
  type Request =
    | (Pick<IBaseballStance, "base" | "phases"> & { type: "stopped"; parts: readonly Outcome[] })
    | (Active & { type: "grounder"; request: Grounder })
    | (Active & { type: "reach"; glove: IAutoMovieMotionHumanEffectorGoal; bare: IAutoMovieMotionHumanEffectorGoal });
  const publish: ReturnType<typeof compileHumanComposition<Phase>> = prepareBuiltinMotion<Phase>(() =>
    compileHumanComposition<Phase>({
      type: "human", timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 }, parts: [], tail: { type: "prepared", index: 0 },
      policy: { family: "baseball" },
    }),
  );
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    input: Request,
  ): ReturnType<typeof publish> {
    if (input.type === "stopped")
      return publish(context, { clocks: [input.phases], parts: [input.base], tails: [input.parts] });
    const { phases, base, crouched, decisive, lowered }: IBaseballStance = input.stance;
    if (input.type === "reach")
      return publish(context, {
        clocks: [phases], parts: [base],
        tails: [[crouched, ...prepareFieldingArms(input.stance, input.glove, input.bare)]],
        decisive, yields: ["head"], interrupts: input.interrupts,
        balance: { by: "trunk", from: { event: "ready" }, to: { event: "relax" } },
      });
    const taking: ReturnType<typeof interceptTake> = take(input.request);
    const body: IAutoMovieMotionHumanPreparedPart = taking.success ? crouched : {
      ...crouched,
      events: [
        ...crouched.events,
        ...phases.events().filter((event: IAutoMovieMotionEvent): boolean => event.name !== decisive),
      ],
    };
    return publish(context, {
      clocks: [phases], parts: [base], tails: [[body, taking]],
      decisive, yields: ["head"], interrupts: input.interrupts,
    });

    function take(request: Grounder): ReturnType<typeof interceptTake> {
      if (request.type === "gloved")
        return interceptTakeGloved(lowered, request.request);
      const meeting: ReturnType<typeof prepareHumanReachIntercept> = prepareHumanReachIntercept(lowered, request.solve);
      if (!meeting.success) return meeting;
      const caught: ReturnType<typeof interceptTake> = interceptTake(lowered, {
        ...request.take, meeting: meeting.value,
      });
      return meeting.warnings === undefined ? caught : {
        ...caught, warnings: [...meeting.warnings, ...(caught.warnings ?? [])],
      };
    }
  };
})();
