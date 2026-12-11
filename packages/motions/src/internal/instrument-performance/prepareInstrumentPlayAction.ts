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
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Voice the notes and reserve the performing hands and optional pedal across the passage. */
export function prepareInstrumentPlayAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
): IAutoMovieMotionHumanPrepared {
  const { instrument, notes, sides, duration, pedal } = context.params;
  const voiced: IAutoMovieMotionHumanHandVoiced =
    requireHumanValidation(
      AutoMovieMotionHumanHand.measureVoice(context, {
        instrument,
        notes,
        ...(sides !== undefined ? { sides } : {}),
      }),
    );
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
        length: voiced.end,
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
  AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    phases.end,
    phases.time("recover"),
    "s",
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanHand.voice(context, {
        phases,
        instrument,
        notes,
        ...(sides !== undefined ? { sides } : {}),
        start: "start",
        time: "play",
      }),
      ...(pedal === undefined
        ? []
        : [AutoMovieMotionHumanFoot.pedal(context, { ...pedal, phases })]),
    ],
    decisive: "note1",
  });
}
