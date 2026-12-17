import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { compileHumanPart } from "./compileHumanPart";

/** Place the prepared bearing on the admitted base, retaining its exact identity and ordered findings. */
export const compileStationaryPress = () => {
  type Instant = "start" | "approach" | "press" | "release" | "end";
  let enter: ReturnType<typeof compileHumanPart<Instant>> | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    press: IAutoMovieMotionHumanCustody.IPreparedPress,
    earlier: readonly { readonly warnings?: readonly IAutoMovieMotionError[] }[],
    interrupts: IAutoMovieMotionHumanPreparedCuts,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    enter ??= compileHumanPart<Instant>({ type: "enteredStanding", props: {} });
    const entered: IAutoMovieMotionHumanAuthoring.IPartOutcome = enter(
      context,
      phases,
      undefined,
      undefined,
      [],
    )!;
    if (!("success" in
      entered))
      throw new Error("Standing admission must report its outcome.");
    if (!entered.success)
      return withContactWarnings({ ...entered, value: null }, ...earlier);
    const base: typeof entered.value = entered.value;
    return prepareHumanAuthoringResult(context, {
      phases,
      base: withContactWarnings(entered, ...earlier),
      parts: [press.place({ phases, base, start: "press", end: "release" })],
      decisive: "press",
      family: "pushCarrier",
      interrupts,
    });
  };
};
