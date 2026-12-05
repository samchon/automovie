import type { IAutoMovieMotionHumanHand } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

import type { Note as PrepareHumanHandVoiceTimingNote } from "./Note";
import type { IHumanVoiceTiming as IPrepareHumanHandVoiceTimingHumanVoiceTiming } from "./IHumanVoiceTiming";
import { badTiming as prepareHumanHandVoiceTimingBadTiming } from "./badTiming";

/** Admit explicit physical boundaries and keep the inferred timing for ordinary notes. */
export function prepare(
  instrument: IAutoMovieMotionHumanHand.IVoiceInstrument,
  notes: readonly PrepareHumanHandVoiceTimingNote[],
): IPrepareHumanHandVoiceTimingHumanVoiceTiming[] {
  return notes.map((note: PrepareHumanHandVoiceTimingNote, index: number): IPrepareHumanHandVoiceTimingHumanVoiceTiming => {
    const path: string = `notes[${index}]`;
    const at: number = AutoMovieMotionHumanRefusal.Bound.least(`${path}.time`, note.time, notes[index - 1]?.time ?? 0, "s");
    const { duration, keyTiming, fretTiming } = note;
    const release: number = at + duration;
    if (keyTiming !== undefined && (instrument.type !== "keys" || fretTiming !== undefined))
      throw prepareHumanHandVoiceTimingBadTiming(`${path}.keyTiming`, [keyTiming.attack, keyTiming.released],
        "the explicit attack and return keys require a keyboard note");
    if (fretTiming !== undefined && instrument.type !== "fretted")
      throw prepareHumanHandVoiceTimingBadTiming(`${path}.fretTiming`, [fretTiming.stop], "an explicit stop requires a fretted note");
    if (keyTiming === undefined) {
      AutoMovieMotionHumanRefusal.Bound.above(`${path}.duration`, duration, 0, "s");
      if (!(release > at))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: `${path}.duration`, value: duration,
          reason: "the duration does not advance the score clock", fix: "lengthen the note",
        });
    } else {
      const { attack, released } = keyTiming;
      if (!(0 <= attack && attack < at && at <= release && release < released))
        throw prepareHumanHandVoiceTimingBadTiming(`${path}.keyTiming`, [attack, at, release, released],
          "key travel needs an increasing attack, bottom, release and return with an optional hold");
      return { at, release, contact: attack, clear: released, attack, released };
    }
    if (fretTiming !== undefined) {
      const { stop, sound, site } = fretTiming;
      if (!(0 <= stop && stop <= at && (sound === undefined ||
          (instrument.type === "fretted" && instrument.sound !== "none" && at <= sound && sound < release))))
        throw prepareHumanHandVoiceTimingBadTiming(`${path}.fretTiming`, [stop, at, sound ?? at, release],
          "fret the string by the beat and sound it before the stopping finger releases");
      return {
        at, release, contact: stop, clear: release,
        ...(sound === undefined ? {} : { sound }),
        ...(site === undefined ? {} : { site }),
      };
    }
    return { at, release, contact: at, clear: release };
  });
}
