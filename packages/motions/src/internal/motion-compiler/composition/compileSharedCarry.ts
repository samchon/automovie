import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { compileHumanPart } from "./compileHumanPart";

/** Lower a reach-only fallback. Evaluate no other lean after the first complete fit. */
export const compileSharedCarry = (angles: readonly number[]) => {
  type Instant = "start" | "travel" | "arrive" | "end";
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  let carry: Reader | undefined;
  let bend: Reader | undefined;
  let retry: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    base: IAutoMovieMotionHumanPreparedPart,
    share: IAutoMovieMotionHumanCustody.IShare<"start" | "travel" | "arrive" | "end">,
    arrival: IAutoMovieRigidTransform,
    interrupts: IAutoMovieMotionHumanPreparedCuts,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const phases: typeof share.phases = share.phases;
    const support: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(
      context,
      [base],
    );
    const grip: { type: "custodyShare"; props: typeof share } = {
      type: "custodyShare",
      props: share,
    };
    carry ??=
      compileHumanPart<Instant>({ type: "input", operation: "custodyShare", index: 0 });
    const carried: Outcome = carry(
      support,
      phases,
      { operands: [grip] },
      base,
      [],
    )!;
    if (
      "success" in carried &&
      !carried.success &&
      carried.errors.every((
      { kind },
    ): boolean => kind === "reach")
    )
      for (const angle of angles) {
        bend ??=
          compileHumanPart<Instant>({ type: "input", operation: "trunkLean", index: 0 });
        const lean: Outcome = bend(
          support,
          phases,
          {
            operands: [
              {
                type: "trunkLean",
                props: {
                  start: "start",
                  end: "end",
                  rise: phases.end,
                  fall: 0,
                  toward: {
                    type: "target",
                    target: { type: "world", transform: arrival },
                  },
                  angle,
                  share: "spine",
                },
              },
            ],
          },
          base,
          [],
        )!;
        if ("success" in lean && !lean.success) continue;
        retry ??=
          compileHumanPart<Instant>({ type: "input", operation: "custodyShare", index: 0, over: [0, 1] });
        const retried: Outcome = retry(
          context,
          phases,
          { operands: [grip] },
          base,
          [lean],
        )!;
        if (!("success" in retried) || retried.success)
          return prepareHumanAuthoringResult(context, { phases, base, parts: [lean, retried], interrupts });
      }
    return prepareHumanAuthoringResult(context, {
      phases,
      base,
      parts: [carried],
      interrupts,
    });
  };
};
