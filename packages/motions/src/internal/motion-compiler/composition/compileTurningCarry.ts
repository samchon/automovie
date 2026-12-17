import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { compileHumanPart } from "./compileHumanPart";

/** Restore only the missing forward bend before binding the two carrying hands on a turn. */
export const compileTurningCarry = () => {
  type Instant = "start" | "travel" | "arrive" | "end";
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let bend: Reader | undefined;
  let straight: Reader | undefined;
  let tilted: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    base: IAutoMovieMotionHumanPreparedPart,
    load: { prop: string; leftSite: string; rightSite: string; pose: IAutoMovieRigidTransform },
    interrupts: IAutoMovieMotionHumanPreparedCuts,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const support: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(
      context,
      [base],
    );
    const opening: ReturnType<ReturnType<typeof prepareReadHumanStanceObservation>> =
      prepareReadHumanStanceObservation(support)(0);
    if (!opening.success) return opening;
    const angle: number = flexion(context.entry.posture) -
      flexion(opening.value);
    const parts: Outcome[] = [];
    if (angle > 0) {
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
                rise: 0,
                fall: 0,
                toward: { type: "heading", azimuth: 0 },
                angle,
                share: "spine",
              },
            },
          ],
        },
        base,
        parts,
      )!;
      if ("success" in lean && !lean.success)
        return withContactWarnings({ ...lean, value: null }, opening);
      parts.push(lean);
    }
    const grip: Reader = parts.length === 0
      ? straight ??= compileHumanPart<Instant>({ type: "input", operation: "custodyShare", index: 0 })
      : tilted ??= compileHumanPart<Instant>({ type: "input", operation: "custodyShare", index: 0, over: [0, 1] });
    parts.push(grip(parts.length === 0 ? support : context, phases, { operands: [{
      type: "custodyShare", props: {
        prop: load.prop, frame: { type: "root" },
        holders: [{ side: "left", site: load.leftSite }, { side: "right", site: load.rightSite }],
        path: [{ time: "start", pose: load.pose }], recourse: [],
      },
    }] }, base, parts)!);
    return withContactWarnings(
      prepareHumanAuthoringResult(context, { phases, base, parts, interrupts }),
      opening,
    );
  };

  function flexion(posture: IAutoMovieMotionHumanPosture): number {
    return (posture.joints.spine?.[0] ?? 0) + (posture.joints.chest?.[0] ?? 0);
  }
};
