import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHandVoicedNote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { measure } from "../gesture-vocabulary/phrases/measure-human-hand-voice/measure";
import { prepareHumanHandVoice } from "../prepared-tracks/prepareHumanHandVoice";
import { prepareSupportedInstrument } from "./prepareSupportedInstrument";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Voice the notes and reserve the performing hands and optional pedal across the passage. */
export function prepareInstrumentPlayAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
): IAutoMovieMotionHumanPrepared {
  const { instrument, notes, duration, pedal, support, strums } = context.params;
  const score: ReturnType<typeof measure> = measure(context, context.params);
  const voiced: IAutoMovieMotionHumanHandVoiced = score.result;
  if (support !== undefined && instrument.type !== "fretted")
    throw createHumanMotionAbort({
      kind: "parameter", axis: "support", value: support,
      reason: "a lap or strap supports a fretted instrument",
      fix: "stage the other instrument independently",
    });
  const first: IAutoMovieMotionHumanHandVoicedNote = voiced.notes[0]!;
  const sounding: AutoMovieHumanSide | undefined =
    instrument.type === "fretted" && instrument.sound !== "none"
      ? first.side === "left"
        ? "right"
        : "left"
      : undefined;
  const firstHand: AutoMovieHumanSide =
    first.digit === undefined ? (sounding ?? first.side) : first.side;
  const playing: Set<AutoMovieHumanSide> = new Set(
    voiced.notes
      .filter(
        ({ digit }: IAutoMovieMotionHumanHandVoicedNote): boolean =>
          digit !== undefined,
      )
      .map(
        ({ side }: IAutoMovieMotionHumanHandVoicedNote): AutoMovieHumanSide =>
          side,
      ),
  );
  if (sounding !== undefined) playing.add(sounding);
  for (const side of playing)
    AutoMovieMotionHumanEntry.free(context, { side, axis: "sides" });
  const supported: ReturnType<typeof prepareSupportedInstrument> | undefined = support === undefined
    ? undefined
    : prepareSupportedInstrument(context, score.prop, support);

  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "play" | "recover" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: {
          type: "aimed",
          reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
            from: { type: "link", link: `${firstHand}Hand` },
            to: { type: "site", entity: instrument.prop, site: first.site },
          })(0),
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
  HumanMotionBound.above(
    "duration",
    phases.end,
    phases.time("recover"),
    "s",
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      prepareHumanHandVoice(context, {
        phases,
        instrument,
        notes,
        ...(strums === undefined ? {} : { strums }),
        start: "start",
        time: "play",
      }, score, supported?.mounting),
      ...(supported === undefined ? [] : [prepareHumanPart({ contacts: [supported.contact] })]),
      ...(pedal === undefined
        ? []
        : [AutoMovieMotionHumanFoot.pedal(context, { ...pedal, phases })]),
    ],
    decisive: "note1",
  });
}
