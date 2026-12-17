import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { compileHumanPart } from "./compileHumanPart";

/** Keep the walking base's footfalls and fit the loaded hand or pair over the admitted trunk. */
export const compileLoadedCarry = () => {
  type Instant = "start" | "lift" | "held" | "end";
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let fit: Reader | undefined;
  let single: Reader | undefined;
  let pair: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    walking: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    base: IAutoMovieMotionHumanPreparedPart,
    force: IAutoMovieMotionHumanBalance.IForce,
    arms: readonly IAutoMovieMotionHumanReach.IArm<Instant>[],
    policy: {
      readonly interrupts: IAutoMovieMotionHumanPreparedCuts;
      readonly defaults: IAutoMovieMotionHumanDefault.IUse[];
      readonly yields: AutoMovieMotionHumanChannelClaim[];
    },
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    fit ??=
      compileHumanPart<Instant>({ type: "input", operation: "balanceLeanInto", index: 0 });
    const leaned: Outcome = fit(
      walking,
      phases,
      {
        operands: [
          {
            type: "balanceLeanInto",
            props: { force, start: "start", end: "end", by: "trunk" },
          },
        ],
      },
      base,
      [],
    )!;
    if (!("success" in
      leaned))
      throw new Error("Load compensation must report its outcome.");
    const parts: Outcome[] = [];
    if (leaned.success) {
      const lean: IAutoMovieMotionHumanPreparedPart = {
        ...leaned.value,
        tracks: leaned.value.tracks.filter((track) => track.type !== "limb"),
      };
      const reach: Outcome = arms.length === 2
        ? (pair ??= compileHumanPart<Instant>({ type: "input", operation: "reachBoth", index: 0, over: [1] }))(
            walking, phases, { operands: [{ type: "reachBoth", props: { left: arms[0]!, right: arms[1]! } }] }, base, [lean],
          )!
        : (single ??= compileHumanPart<Instant>({ type: "input", operation: "reachArm", index: 0, over: [1] }))(
            walking, phases, { operands: [{ type: "reachArm", props: arms[0]! }] }, base, [lean],
          )!;
      parts.push(reach, { ...leaned, value: lean });
    } else parts.push(leaned);
    parts.push(prepareHumanPart({ defaults: policy.defaults }));
    return prepareHumanAuthoringResult(context, {
      phases,
      base,
      parts,
      interrupts: policy.interrupts,
      yields: policy.yields,
    });
  };
};
