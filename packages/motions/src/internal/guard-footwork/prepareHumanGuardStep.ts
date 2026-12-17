import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanDefaults,
} from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanGuardHold } from "../guard-pose/prepareHumanGuardHold";
import { readHumanGuardForm } from "../guard-pose/readHumanGuardForm";
import { readHumanGuardStance } from "../guard-pose/readHumanGuardStance";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { LONGEST } from "../walk-footprints/plan-human-walk/LONGEST";

/** Plan the guarded step and exchange of bearing. */
export function prepareHumanGuardStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
): IAutoMovieResult<
  IAutoMovieMotionHumanAuthoring.IPrepare,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAuthoring.IPrepare | null
> {
  const p: IAutoMovieMotionHumanStep.IParams = context.params;
  const requested: number = p.steps ?? 1;
  const count: number = Math.round(requested);
  if (!(count >= 1)) {
    const valid: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "steps",
      requested,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        whole: true,
        unit: "",
      },
    );
    if (!valid.success) return humanValidationFailure(context, valid.errors);
  }
  const turn: number = p.turn ?? 0;
  const rotation: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "turn",
    turn,
    {
      kind: "range",
      minimum: -90 * count,
      maximum: 90 * count,
      unit: "deg",
    },
  );
  if (!rotation.success)
    return humanValidationFailure(context, rotation.errors);
  const stood: IAutoMovieMotionHumanGuard.IStance = readHumanGuardStance(
    context,
  );
  const lead: AutoMovieHumanSide = stood.lead;
  const forward: IAutoMovieVector3 = stood.line;
  const left: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    { x: 0, y: 1, z: 0 },
    forward,
  );
  const swap: boolean = p.lead !== undefined && p.lead !== lead;
  const transition: boolean = turn !== 0 || swap;
  const share: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "step.stanceShare" },
  );
  // A stance one foot stands (the other lifted by a flinch or a kick) spans
  // nothing, so a step from it re-forms the performer's own fighting stance
  // (`AutoMovieMotionHumanGuard.take`) and covers its share of that length.
  const formed: ReturnType<typeof readHumanGuardForm> | undefined =
    p.length === undefined && !transition && stood.length === 0
      ? readHumanGuardForm(context)
      : undefined;
  const span: number =
    formed === undefined
      ? stood.length
      : 2 * formed.form.length * context.body.measure.shoulderHalfWidth;
  const length: number = p.length ?? (transition ? 0 : share.value * span);
  // The foot that leads the step moves first, so the stance opens by the
  // step's length before the other foot follows; the open stance stays
  // within the legs' longest step (Perry and Burnfield).
  const stride: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "length",
    length,
    {
      kind: "range",
      minimum: 0,
      maximum: Math.max(
        0,
        LONGEST * context.body.measure.hipHeight - stood.length,
      ),
      unit: "m",
      ...(transition ? {} : { open: "minimum" }),
    },
  );
  if (!stride.success) return humanValidationFailure(context, stride.errors);
  const period: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "step.period" },
  );
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"lift" | "follow" | "rest">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "lift", length: period.value / 2, event: false },
        { name: "follow", length: period.value / 2, event: false },
        ...(count === 1
          ? []
          : [{ name: "rest" as const, length: (count - 1) * period.value, event: false }]),
      ],
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const unit: IAutoMovieVector3 =
    p.direction === "forward"
      ? forward
      : p.direction === "back"
        ? AutoMovieCoreVector3.scale(forward, -1)
        : p.direction === "left"
          ? left
          : AutoMovieCoreVector3.scale(left, -1);
  const pivot: AutoMovieHumanSide | undefined =
    length === 0 && turn !== 0 && !swap ? lead : undefined;
  const step: ReturnType<typeof AutoMovieMotionHumanStep.shuffle> =
    AutoMovieMotionHumanStep.shuffle(context, {
      phases,
      travel: AutoMovieCoreVector3.scale(unit, length),
      start: "lift",
      end: "follow",
      follow: {
        type: "step",
        start: "follow",
        end: count === 1 ? "end" : "rest",
      },
      count,
      turn: turn / count,
      ...(pivot === undefined ? {} : { pivot }),
      ...(p.lead === undefined ? {} : { lead: p.lead }),
    });
  if (!step.success && step.value === null)
    return withContactWarnings({ ...step, value: null }, clock);
  const base: ReturnType<typeof AutoMovieMotionHumanBase.entered> =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const defaults: ReturnType<typeof prepareHumanPart> = prepareHumanPart({
    defaults: [share.use, period.use],
    ...(formed === undefined ? {} : { variations: formed.variations }),
  });
  if (!step.success)
    return withContactWarnings({
      ...step,
      value: { phases, base, parts: [step.value!, defaults] },
    }, clock);
  // Only raise unheld hands into the fighting guard; a hand already carrying a
  // prop (e.g. a tennis racket or blade) stays free of guard claims.
  const freeSides: readonly AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === undefined,
  );
  const held: ReturnType<typeof prepareHumanGuardHold> | undefined =
    freeSides.length === 0
      ? undefined
      : prepareHumanGuardHold(
          AutoMovieMotionHumanAuthoring.over(context, [step.value]),
          {
            phases,
            start: "start",
            end: "end",
            lead,
            sides: freeSides,
            ...(p.guard === undefined ? {} : { style: p.guard }),
          },
        );
  const value: IAutoMovieMotionHumanAuthoring.IPrepare = {
    phases,
    base,
    parts: [step.value, ...(held?.success ? [held.value] : []), defaults],
  };
  return held === undefined
    ? withContactWarnings({ success: true, value }, clock, step)
    : withContactWarnings({ ...held, value }, clock, step);
}
