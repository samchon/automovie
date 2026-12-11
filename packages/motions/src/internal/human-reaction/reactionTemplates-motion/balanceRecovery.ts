import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../../authoring/AutoMovieMotionHumanStep";
import type {
  AutoMovieMotionHumanReaction,
} from "../../../reaction/AutoMovieMotionHumanReaction";
import { admitHumanEntryBase } from "../../action-entry/requireHumanEntryBase";
import { admitHumanEntryPlanted } from "../../action-entry/requireHumanEntryPlanted";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";

/**
 * Regain balance on the feet after a bump or sudden movement underfoot.
 *
 * @see AutoMovieMotionHumanStep.capture
 * @mechanics delegated
 */
export function balanceRecovery(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IBalanceRecovery>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const entered = admitHumanEntryBase(context, ["standing"]);
  if (!entered.success) return entered;
  const planted = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const { impulse, wait, recover }: AutoMovieMotionHumanReaction.IBalanceRecovery = context.params;
  const duration = admitHumanNumericRange("recover", recover, {
    kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s",
  });
  if (!duration.success) return duration;
  const schedule = readHumanValidation(context, () => AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: wait, fixed: true, event: false },
      { name: "disturbed", length: duration.value, fixed: true },
    ],
  }));
  if (!schedule.success) return schedule;
  const phases = schedule.value;
  const capture = AutoMovieMotionHumanStep.capture(context, {
    phases, impulse, time: "disturbed",
  });
  if (capture.success) {
    const prepared = readHumanValidation(context, () => AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [capture.value],
      decisive: "disturbed",
    }));
    return capture.warnings === undefined ? prepared : { ...prepared, warnings: capture.warnings };
  }
  const captured = capture.value;
  const end = captured?.events.at(-1)?.time ?? phases.time("disturbed");
  if (end <= 0) return { ...capture, value: null };
  const prefix = {
    ...phases,
    end,
    events: () => phases.events().filter((event) => event.time < end),
  };
  const parts = captured === null ? [] : [{
    ...captured,
    contacts: captured.contacts.map((contact) => ({
      ...contact,
      start: (contact.start * phases.end) / end,
      end: (contact.end * phases.end) / end,
    })),
  }];
  const prepared = readHumanValidation(context, () => AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: prefix,
    base: AutoMovieMotionHumanBase.entered(context, { phases: prefix }),
    parts,
  }));
  return {
    ...capture,
    value: prepared.value,
    errors: prepared.success ? capture.errors : [...capture.errors, ...prepared.errors],
  };
}
