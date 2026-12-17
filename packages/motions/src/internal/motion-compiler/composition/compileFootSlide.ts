import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { compileHumanPart } from "./compileHumanPart";

/** Lower the entry, trunk and replacement contact once per instruction, on first demand. */
export const compileFootSlide = () => {
  type Reader = ReturnType<typeof compileHumanPart<string>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let enter: Reader | undefined;
  let bend: Reader | undefined;
  let replace: Reader | undefined;
  return function activate<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    clock: IAutoMovieResult.ISuccess<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError>,
    lean: Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">,
    slide: Omit<IAutoMovieMotionHumanFoot.ISlide<Instant>, "phases">,
    decisive: Instant,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const phases: typeof clock.value = clock.value;
    enter ??= compileHumanPart<string>({ type: "entered", props: {} });
    const base: Outcome = enter(context, phases, undefined, undefined, [])!;
    if ("success" in base)
      throw new Error("Entry must supply the original support.");
    bend ??=
      compileHumanPart<string>({ type: "input", operation: "trunkLean", index: 0 });
    const backward: Outcome = bend(
      context,
      phases,
      {
        operands: [{ type: "trunkLean", props: lean }],
      },
      base,
      [],
    )!;
    if (!("success" in
      backward))
      throw new Error("A trunk fit must report its outcome.");
    if (!backward.success)
      return withContactWarnings(prepareHumanAuthoringResult(context, { phases, base, parts: [backward] }), clock);
    replace ??=
      compileHumanPart<string>({ type: "input", operation: "footSlide", index: 0, over: [0, 1] });
    const heel: Outcome = replace(
      context,
      phases,
      {
        operands: [{ type: "footSlide", props: slide }],
      },
      base,
      [backward],
    )!;
    if (!("success" in
      heel))
      throw new Error("A heel fit must report its outcome.");
    const foot: string | undefined = heel.success
      ? `${slide.side}Foot`
      : undefined;
    const value: IAutoMovieMotionHumanPreparedPart = heel.success
      ? {
          ...backward.value,
          contacts: backward.value.contacts.filter(
            (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
              contact.part !== foot || contact.kind !== "plant",
          ),
        }
      : backward.value;
    return prepareHumanAuthoringResult(context, {
      phases,
      base: { ...clock, value: base },
      parts: [{ ...backward, value }, heel],
      decisive,
    });
  };
};
