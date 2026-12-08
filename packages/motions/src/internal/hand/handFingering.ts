import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTypingFinger } from "../device-touch/IHumanTypingFinger";
import { humanTypingFinger } from "../device-touch/humanTypingFinger";
import type { IFingered as IHumanFingeringFingered } from "../piano-playing/human-fingering/IFingered";
import { fingered as humanFingeringFingered } from "../piano-playing/human-fingering/fingered";
import { spans as humanFingeringSpans } from "../piano-playing/human-fingering/spans";
import { TIPS } from "./TIPS";
import { fingerContacts } from "./fingerContacts";

/**
 * Choose the digit for each piano note, keystroke or press on a prop.
 */
export function handFingering<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IFingering<Instant>,
): readonly IAutoMovieMotionHumanHand.IAssignment[] {
  if (props.type === "sites") return fingerContacts(context, props);
  if (props.type === "typing")
    return props.keystrokes.map(
      (
        stroke: IAutoMovieMotionHumanHand.IKeystroke<Instant>,
        note: number,
      ): IAutoMovieMotionHumanHand.IAssignment => {
        const finger: IHumanTypingFinger | undefined = humanTypingFinger(
          stroke.key,
        );
        if (finger === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keystrokes[${note}].key`,
            value: stroke.key,
            reason:
              "the key is not one lower-case character printed on a US QWERTY key, nor the space bar",
            fix: 'name the unshifted key, one lower-case character, or " " for the space bar',
          });
        return { note, ...finger };
      },
    );
  const pitches: number[] = props.notes.map(
    (note: IAutoMovieMotionHumanHand.INote, i: number): number => {
      if (note.pitch === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `notes[${i}].pitch`,
          value: i,
          reason:
            "a fingering is chosen from the notes' pitches, and this note has none",
          fix: "give every note its MIDI pitch",
        });
      return note.pitch;
    },
  );
  const fingered: IHumanFingeringFingered | null = humanFingeringFingered(
    props.side,
    pitches,
  );
  if (fingered === null) {
    const k: number = pitches.findIndex(
      (p: number, i: number): boolean =>
        i + 1 < pitches.length &&
        [1, 2, 3, 4, 5].every((f: number): boolean =>
          [1, 2, 3, 4, 5].every(
            (g: number): boolean =>
              humanFingeringSpans(
                f,
                g,
                (props.side === "left" ? -1 : 1) * (pitches[i + 1]! - p),
              ) === Infinity,
          ),
        ),
    );
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "notes",
      value: k,
      reason: `no two fingers of one hand span the leap from note ${k} to note ${k + 1} without moving the hand`,
      fix: "split the passage at the leap and finger each part with its own call",
    });
  }
  return fingered.fingers.map(
    (
      finger: number,
      note: number,
    ): IAutoMovieMotionHumanHand.IAssignment => ({
      note,
      side: props.side,
      digit: TIPS[finger - 1]!,
    }),
  );
}
