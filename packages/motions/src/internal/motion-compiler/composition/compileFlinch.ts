import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { compileHumanPart } from "./compileHumanPart";

/** Use every admitted trunk layer for the covers. Closing hands run afterwards on the original context. */
export const compileFlinch = () => {
  type Instant = "start" | "strokeStart" | "stroke" | "relax" | "end";
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let enter: Reader | undefined;
  let bend: Reader | undefined;
  let lower: Reader | undefined;
  let cover: Reader | undefined;
  let close: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    requests: {
      readonly lean: IAutoMovieMotionHumanPartTrunkLean<Instant>["props"];
      readonly duck: IAutoMovieMotionHumanPartAdd<Instant>["props"];
      readonly cover: Record<AutoMovieHumanSide, IAutoMovieMotionHumanPartReachArm<Instant>["props"]>;
      readonly interrupts: IAutoMovieMotionHumanPreparedCuts;
      readonly accepts: IAutoMovieMotionHumanPreparedCuts;
      readonly variations: IAutoMovieMotionHumanVariation.IUse[];
    },
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    enter ??= compileHumanPart<Instant>({ type: "entered", props: {} });
    const base: Outcome = enter(context, phases, undefined, undefined, [])!;
    if ("success" in base)
      throw new Error("Entry must supply the original support.");
    bend ??=
      compileHumanPart<Instant>({ type: "input", operation: "trunkLean", index: 0 });
    const leaned: Outcome = bend(
      context,
      phases,
      { operands: [{ type: "trunkLean", props: requests.lean }] },
      base,
      [],
    )!;
    lower ??=
      compileHumanPart<Instant>({ type: "input", operation: "add", index: 0 });
    const ducked: Outcome = lower(
      context,
      phases,
      { operands: [{ type: "add", props: requests.duck }] },
      base,
      [],
    )!;
    const parts: Outcome[] = [leaned, ducked];
    const layers: IAutoMovieMotionHumanPreparedPart[] = [base];
    for (const part of parts)
      if (!("success" in part)) layers.push(part);
      else if (part.success) layers.push(part.value);
    const over: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(
      context,
      layers,
    );
    const free: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === undefined,
    );
    const goals: typeof requests.cover | undefined = free.length === 0
      ? undefined
      : requests.cover;
    const { interrupts, accepts, variations }: typeof requests = requests;
    parts.push(prepareHumanPart({ variations }));
    for (const side of free) {
      cover ??=
        compileHumanPart<Instant>({ type: "input", operation: "reachArm", index: 0 });
      parts.push(
        cover(over, phases, { operands: [{ type: "reachArm", props: goals![side] }] }, base, parts)!,
      );
    }
    for (const side of free) {
      close ??=
        compileHumanPart<Instant>({ type: "input", operation: "handShape", index: 0 });
      parts.push(close(context, phases, { operands: [{
        type: "handShape", props: { side, shape: "fist", start: "start", end: "end" },
      }] }, base, parts)!);
    }
    return prepareHumanAuthoringResult(context, {
      phases,
      base,
      parts,
      decisive: "stroke",
      interrupts,
      accepts,
    });
  };
};
