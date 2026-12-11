import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHandVoicedNote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { measure } from "../gesture-vocabulary/phrases/measure-human-hand-voice/measure";
import { prepareHumanHandVoice } from "../prepared-tracks/prepareHumanHandVoice";
import { prepareSupportedInstrument } from "./prepareSupportedInstrument";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/** Voice the notes and reserve the performing hands and optional pedal across the passage. */
export function prepareInstrumentPlayAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { instrument, notes, duration, pedal, support, strums } = context.params;
  const planned: IAutoMovieResult<ReturnType<typeof measure>, IAutoMovieMotionError, null> = readHumanValidation(context, (): ReturnType<typeof measure> => measure(context, context.params));
  if (!planned.success) return planned;
  const score: ReturnType<typeof measure> = planned.value;
  const voiced: IAutoMovieMotionHumanHandVoiced = score.result;
  if (support !== undefined && instrument.type !== "fretted")
    return humanValidationFailure(context, [{
      kind: "parameter", axis: "support", value: support,
      reason: "a lap or strap supports a fretted instrument",
      fix: "stage the other instrument independently",
    }]);
  const first: IAutoMovieMotionHumanHandVoicedNote = voiced.notes[0]!;
  const sounding: AutoMovieHumanSide | undefined =
    instrument.type === "fretted" && instrument.sound !== "none"
      ? first.side === "left"
        ? "right"
        : "left"
      : undefined;
  const firstHand: AutoMovieHumanSide =
    first.digit === undefined ? (sounding ?? first.side) : first.side;
  const supported: ReturnType<typeof prepareSupportedInstrument> | undefined = support === undefined
    ? undefined
    : prepareSupportedInstrument(context, score.prop, support);
  if (supported?.success === false) return supported;
  const distance: IAutoMovieResult<number, IAutoMovieMotionError, null> = readHumanValidation(context, (): number => AutoMovieMotionHumanFrame.prepareDistance(context, {
    from: { type: "link", link: `${firstHand}Hand` },
    to: { type: "site", entity: instrument.prop, site: first.site },
  })(0));
  if (!distance.success) return distance;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "play" | "recover">> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      {
        name: "approach",
        length: {
          type: "aimed",
          reach: distance.value,
          target: 0,
        },
        event: false,
      },
      {
        name: "play",
        length: Math.max(voiced.end, ...(strums ?? []).map(({ end }): number => end)),
        fixed: true,
      },
      {
        name: "recover",
        length:
          duration === undefined
            ? AutoMovieMotionHumanPhases.pause("brief")
            : { type: "at", time: duration },
        event: false,
        fixed: true,
      },
    ],
  });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "play" | "recover" | "end"> = clock.value;
  const recovery: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    phases.end,
    { kind: "range", minimum: phases.time("recover"), maximum: null, unit: "s", open: "minimum" },
  );
  if (!recovery.success) return humanValidationFailure(context, recovery.errors, phases.time("recover"));
  const voice: ReturnType<typeof prepareHumanHandVoice> = prepareHumanHandVoice(context, {
    phases,
    instrument,
    notes,
    ...(strums === undefined ? {} : { strums }),
    start: "start",
    time: "play",
  }, score, supported?.value.mounting, true);
  const foot: ReturnType<typeof AutoMovieMotionHumanFoot.pedal> | undefined = pedal === undefined
    ? undefined
    : AutoMovieMotionHumanFoot.pedal(context, { ...pedal, phases });
  const parts: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [
    ...(voice.success ? [voice] : []),
    ...(supported === undefined ? [] : [{ ...supported, value: prepareHumanPart({ contacts: [supported.value.contact] }) }]),
    ...(foot?.success === true ? [foot] : []),
    ...(voice.success ? [] : [voice]),
    ...(foot?.success === false ? [foot] : []),
  ];
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "note1",
  });
}
