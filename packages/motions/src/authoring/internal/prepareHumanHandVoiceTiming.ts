import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedScalar } from "../../internal/prepared-track-sampling/prepareReadPreparedScalar";

export namespace prepareHumanHandVoiceTiming {
  /** A note's mechanical occupancy and audible event in passage seconds. */
  export interface IHumanVoiceTiming {
    at: number;
    release: number;
    contact: number;
    clear: number;
    attack?: number;
    released?: number;
    sound?: number;
    site?: string;
  }

  /** Admit explicit physical boundaries and keep the inferred timing for ordinary notes. */
  export function prepare(
    instrument: IAutoMovieMotionHumanHand.IVoiceInstrument,
    notes: readonly Note[],
  ): IHumanVoiceTiming[] {
    return notes.map((note: Note, index: number): IHumanVoiceTiming => {
      const path: string = `notes[${index}]`;
      const at: number = AutoMovieMotionHumanRefusal.Bound.least(`${path}.time`, note.time, notes[index - 1]?.time ?? 0, "s");
      const { duration, keyTiming, fretTiming } = note;
      const release: number = at + duration;
      if (keyTiming !== undefined && (instrument.type !== "keys" || fretTiming !== undefined))
        throw badTiming(`${path}.keyTiming`, [keyTiming.attack, keyTiming.released],
          "the explicit attack and return keys require a keyboard note");
      if (fretTiming !== undefined && instrument.type !== "fretted")
        throw badTiming(`${path}.fretTiming`, [fretTiming.stop], "an explicit stop requires a fretted note");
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
          throw badTiming(`${path}.keyTiming`, [attack, at, release, released],
            "key travel needs an increasing attack, bottom, release and return with an optional hold");
        return { at, release, contact: attack, clear: released, attack, released };
      }
      if (fretTiming !== undefined) {
        const { stop, sound, site } = fretTiming;
        if (!(0 <= stop && stop <= at && (sound === undefined ||
            (instrument.type === "fretted" && instrument.sound !== "none" && at <= sound && sound < release))))
          throw badTiming(`${path}.fretTiming`, [stop, at, sound ?? at, release],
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

  /** Admit and order exact crossings for a stroke already ordered by string. */
  export function arrangeHumanVoiceCrossings<Stroke extends ICrossing>(
    chord: Stroke[],
    strum: boolean,
    nextBeat: number,
  ): Stroke[] {
    const authored: Stroke | undefined = chord.find(
      (item: Stroke): boolean => item.sound !== undefined,
    );
    if (authored === undefined) return chord;
    const missing: Stroke | undefined = chord.find(
      (item: Stroke): boolean => item.sound === undefined,
    );
    if (strum && missing !== undefined)
      throw badTiming(`notes[${missing.index}].fretTiming`, [authored.sound!],
        "a strum with authored crossings needs a crossing time for every string");
    if (strum && chord.length > 1) {
      const direction: number = Math.sign(
        chord.at(-1)!.sound! - chord[0]!.sound!,
      );
      for (let i: number = 1; i < chord.length; ++i) {
        const previous: number = chord[i - 1]!.sound!;
        const crossing: Stroke = chord[i]!;
        if (direction === 0 || Math.sign(crossing.sound! - previous) !== direction)
          throw badTiming(`notes[${crossing.index}].fretTiming.sound`, [previous, crossing.sound!],
            "a single strum crosses the strings in one direction at distinct seconds");
      }
    }
    for (const item of chord)
      if (item.sound !== undefined && !(item.sound < nextBeat))
        throw badTiming(`notes[${item.index}].fretTiming.sound`, [item.sound, nextBeat],
          "a sounding stroke needs to cross the strings before the next beat");
    if (strum) chord.sort((a: Stroke, b: Stroke): number => a.sound! - b.sound!);
    return chord;
  }

  /** Give the key travel and fingertip clearance their separate prepared curves. */
  export function prepareAuthoredVoiceKeyStroke(
    from: number,
    attack: number,
    at: number,
    release: number,
    released: number,
    to: number,
  ): IAuthoredKeyStroke {
    const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
      { type: "stop", time: attack, value: 0 },
      { type: "stop", time: at, value: 1 },
      ...(release > at ? [{ type: "stop", time: release, value: 1 } as const] : []),
      { type: "stop", time: released, value: 0 },
    ];
    const gap: AutoMovieEngineMotionKeyCurve.IKey[] = [
      ...(from < attack ? [{ type: "stop", time: from, value: 1 } as const] : []),
      { type: "stop", time: attack, value: 0 },
      { type: "stop", time: released, value: 0 },
      ...(released < to ? [{ type: "stop", time: to, value: 1 } as const] : []),
    ];
    return {
      keys,
      depth: prepareReadPreparedScalar(
        prepareHumanCurve({ type: "scalar", keys }),
      ),
      gap: prepareReadPreparedScalar(
        prepareHumanCurve({ type: "scalar", keys: gap }),
      ),
    };
  }

  interface IKeyTiming {
    attack: number;
    released: number;
  }

  interface IFretTiming {
    stop: number;
    sound?: number;
    site?: string;
  }

  type Note = IAutoMovieMotionHumanHand.IVoiceNote & {
    keyTiming?: IKeyTiming;
    fretTiming?: IFretTiming;
  };

  /** The depressed share and separate clearance between the fingertip and the moving key. */
  interface IAuthoredKeyStroke {
    keys: readonly AutoMovieEngineMotionKeyCurve.IKey[];
    depth(t: number): number;
    gap(t: number): number;
  }

  /** A potentially authored crossing already bound to a sounding string. */
  interface ICrossing {
    index: number;
    sound?: number;
  }

  /** Diagnose a note's unusable authored contact times. */
  function badTiming(axis: string, value: number[], reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      reason,
      fix: "give ordered times in passage seconds and match the timing to the instrument",
    });
  }
}
