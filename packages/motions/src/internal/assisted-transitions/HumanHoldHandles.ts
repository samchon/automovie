import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import type { HandlesInstant } from "./HandlesInstant";
import { prepareHandleGrips } from "./prepareHandleGrips";

/**
 * Keep both of a walker's hands on a moving implement's two handles, as a
 * ploughman holds a walking plough.
 *
 * An overlay on the walk underneath (`Base.entered`), which keeps the steps
 * and the trunk. Each hand grips its handle where the implement has it at
 * every second (`AutoMovieMotionHumanGrip.on`, the arm's one planned
 * trajectory onto the moving site, the digits closing on its solid), from the
 * start until `handlesOn`, holds it, opens at `handlesOff` and is back on the
 * walk's arm swing by the end. The reach and the release take `transition`
 * seconds each, the hold the rest of `duration`.
 *
 * Refused: `parameter` on each nonpositive or nonfinite time and on
 * `transition` when the reach and the release do not
 * leave a hold (`transition` not above 0, or twice it not below `duration`);
 * `base` on `carrier` with no walk underneath; and `Grip.on`'s refusals for a
 * handle the implement does not declare or the arm cannot reach.
 */
export function HumanHoldHandles(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldHandles>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    on,
    left = "leftHandle",
    right = "rightHandle",
    duration,
    transition,
  }: IAutoMovieMotionHumanHoldHandles = context.params;
  const validDuration: boolean = Number.isFinite(duration) && duration > 0;
  const validTransition: boolean = Number.isFinite(transition) &&
    transition > 0;
  if (!validDuration) {
    const findings: IHumanMotionAbortProps[] = [];
    for (const axis of ["duration", "transition"] as const) {
      if (axis === "duration" ? validDuration : validTransition) continue;
      findings.push({
        kind: "parameter",
        axis,
        value: axis === "duration" ? duration : transition,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: "each handle interval needs a finite positive duration",
        fix: "supply a finite number of seconds above zero",
      });
    }
    return humanValidationFailure(context, findings);
  }
  if (!validTransition || 2 * transition >= duration)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: duration / 2,
        unit: "s",
        open: "both",
      },
      reason: "the reach and the release leave no hold between them",
      fix: "give a transition above 0 and shorter than half the duration",
    }]);
  if (context.carrier === undefined)
    return humanValidationFailure(context, [{
      kind: "base",
      axis: "carrier",
      value: context.entry.base.kind,
      reason: "the handles are held over a walk that owns the steps",
      fix: "put holdHandles over an authored walk",
    }], 0, context.entry.posture.root);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"reach" | "held" | "letGo", "handlesOn" | "handlesOff">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "reach", length: transition, fixed: true },
        { name: "held", length: duration - 2 * transition, still: true },
        { name: "letGo", length: transition, fixed: true },
      ],
      names: { held: "handlesOn", letGo: "handlesOff" },
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<HandlesInstant> = clock.value;
  return prepareHandleGrips(context, {
    clocks: [phases],
    parts: [
      {
        ...clock,
        value: AutoMovieMotionHumanBase.entered(context, { phases }),
      },
    ],
    operands: (["left", "right"] as const).map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPartGripOn<HandlesInstant> => ({
        type: "gripOn",
        props: {
          target: {
            type: "site",
            entity: on,
            site: side === "left" ? left : right,
          },
          side,
          time: "held",
          release: "letGo",
          back: "end",
        },
      }),
    ),
  });
}
