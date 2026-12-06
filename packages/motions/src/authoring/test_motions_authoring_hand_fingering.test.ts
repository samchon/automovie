import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { spans as humanFingeringSpans } from "../internal/piano-playing/human-fingering/spans";

/**
 * `AutoMovieMotionHumanHand.fingering` chooses the least-difficulty fingering
 * of Parncutt et al. (1997) for a piano line.
 *
 * Scenarios:
 *
 * 1. The span rules reproduce the paper's Table 2, cell for cell, on a sample
 *    of its finger pairs and intervals, and leave an interval past MaxPrac
 *    unplayable.
 * 2. The right hand's ascending C major scale from C4 is fingered
 *    1-2-3-1-2-3-4-5, the standard fingering the model is built to predict.
 * 3. The left hand on a line mirrored about D4 (the keyboard's axis of
 *    symmetry, which keeps each key's colour) takes the right hand's
 *    fingers.
 * 4. A single white note takes the thumb, the smallest finger of equal
 *    difficulty, and the same call twice gives the same fingering.
 * 5. A note with no pitch refuses on its `pitch`; a 30-semitone leap refuses
 *    on `notes` at its first note.
 * 6. A QWERTY sample takes touch typing's fingers: each home-row
 *    key its own finger at rest, `t`, `b` and `g` the left index, `y`, `n`
 *    and `m` the right index, `6` the right index above `y`, `q` and `z` the
 *    left little finger, the space bar the right thumb; every assignment
 *    names its hand and its finger's home key. "the quick brown fox" returns
 *    ordered assignments for both hands. An upper-case key refuses on its
 *    indexed `key`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the table identity, the scale, the mirror, the single note, determinism, the touch-typing map and the three refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner and the solver's span rules on stated pitches and keys.
 * @evidence contracts/development/testing.md#independent-expectations Table 2's cells are the paper's printed sums of the Stretch, Small-Span and Large-Span rules; the C major scale's 1-2-3-1-2-3-4-5 is the textbook right-hand fingering; the keyboard's black and white pattern is symmetric about D, so a mirrored line is the same line for the other hand; the typed fingers are the touch-typing chart's columns, written out by hand per key.
 */
export async function test_motions_authoring_hand_fingering(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  // Table 2: [first finger, second finger, interval, printed difficulty].
  const cells: readonly (readonly [number, number, number, number])[] = [
    [1, 2, -5, 10],
    [1, 2, 1, 0],
    [1, 2, 9, 6],
    [1, 3, -4, 11],
    [1, 3, 1, 2],
    [1, 4, -3, 12],
    [1, 5, 15, 9],
    [1, 5, 1, 6],
    [2, 3, 3, 2],
    [2, 4, 7, 10],
    [2, 4, 1, 4],
    [2, 5, 2, 6],
    [2, 5, 10, 12],
    [3, 4, 4, 8],
    [3, 5, 7, 10],
    [4, 5, 5, 10],
  ];
  for (const [f, g, interval, points] of cells)
    TestValidator.equals(
      `Table 2: ${f}-${g} over ${interval} semitones`,
      humanFingeringSpans(f, g, interval),
      points,
    );
  TestValidator.predicate(
    "an interval past MaxPrac is unplayable",
    humanFingeringSpans(1, 2, 11) === Infinity &&
      humanFingeringSpans(3, 4, 5) === Infinity,
  );

  function fingers(
    side: "left" | "right",
    pitches: readonly number[],
  ): number[] {
    return AutoMovieMotionHumanHand.fingering(context, {
      type: "piano",
      side,
      notes: pitches.map(
        (pitch: number, i: number): IAutoMovieMotionHumanHand.INote => ({
          target: { type: "world", transform: IDENTITY },
          time: i * 0.25,
          pitch,
        }),
      ),
    }).map(
      (a: IAutoMovieMotionHumanHand.IAssignment): number =>
        TIPS.indexOf(a.digit) + 1,
    );
  }
  const scale: readonly number[] = [60, 62, 64, 65, 67, 69, 71, 72];
  TestValidator.equals(
    "the right hand's C major scale",
    fingers("right", scale),
    [1, 2, 3, 1, 2, 3, 4, 5],
  );
  const line: readonly number[] = [60, 64, 62, 67, 65, 69, 70, 72, 67];
  TestValidator.equals(
    "the left hand on the mirrored line takes the right hand's fingers",
    fingers(
      "left",
      line.map((p: number): number => 2 * 62 - p),
    ),
    fingers("right", line),
  );
  TestValidator.equals(
    "a single white note takes the thumb",
    fingers("right", [60]),
    [1],
  );
  TestValidator.equals(
    "the fingering is deterministic",
    fingers("right", line),
    fingers("right", line),
  );

  TestValidator.equals(
    "a note with no pitch refuses on its pitch",
    refusal(
      (): unknown =>
        AutoMovieMotionHumanHand.fingering(context, {
          type: "piano",
          side: "right",
          notes: [
            {
              target: { type: "world", transform: IDENTITY },
              time: 0,
              pitch: 60,
            },
            { target: { type: "world", transform: IDENTITY }, time: 0.25 },
          ],
        }),
    ),
    {
      kind: "parameter",
      axis: "notes[1].pitch",
      value: 1,
      feasible: null,
      reason:
        "a fingering is chosen from the notes' pitches, and this note has none",
      fix: "give every note its MIDI pitch",
    },
  );
  TestValidator.equals(
    "a 30-semitone leap refuses on the notes",
    refusal((): unknown => fingers("right", [60, 62, 92])),
    {
      kind: "parameter",
      axis: "notes",
      value: 1,
      feasible: null,
      reason:
        "no two fingers of one hand span the leap from note 1 to note 2 without moving the hand",
      fix: "split the passage at the leap and finger each part with its own call",
    },
  );

  function typed(
    text: string,
  ): readonly IAutoMovieMotionHumanHand.IAssignment[] {
    return AutoMovieMotionHumanHand.fingering(context, {
      type: "typing",
      keystrokes: [...text].map(
        (key: string): IAutoMovieMotionHumanHand.IKeystroke => ({
          key,
          time: "type",
        }),
      ),
    });
  }
  // The chart, by hand: [key, side, digit, home].
  const chart: readonly (readonly [
    string,
    "left" | "right",
    IAutoMovieMotionHumanHand.DigitSurface,
    string,
  ])[] = [
    ["a", "left", "littleTip", "a"],
    ["s", "left", "ringTip", "s"],
    ["d", "left", "middleTip", "d"],
    ["f", "left", "indexTip", "f"],
    ["j", "right", "indexTip", "j"],
    ["k", "right", "middleTip", "k"],
    ["l", "right", "ringTip", "l"],
    [";", "right", "littleTip", ";"],
    ["t", "left", "indexTip", "f"],
    ["g", "left", "indexTip", "f"],
    ["b", "left", "indexTip", "f"],
    ["y", "right", "indexTip", "j"],
    ["n", "right", "indexTip", "j"],
    ["m", "right", "indexTip", "j"],
    ["6", "right", "indexTip", "j"],
    ["q", "left", "littleTip", "a"],
    ["z", "left", "littleTip", "a"],
    ["p", "right", "littleTip", ";"],
    ["'", "right", "littleTip", ";"],
    [",", "right", "middleTip", "k"],
    [" ", "right", "thumbTip", " "],
  ];
  const keys: string = chart.map(([key]): string => key).join("");
  TestValidator.equals(
    "every key takes touch typing's hand, finger and home",
    typed(keys).map(
      (a: IAutoMovieMotionHumanHand.IAssignment) =>
        [a.note, a.side, a.digit, a.home] as const,
    ),
    chart.map(
      ([, side, digit, home], note: number) =>
        [note, side, digit, home] as const,
    ),
  );
  const sentence: readonly IAutoMovieMotionHumanHand.IAssignment[] = typed(
    "the quick brown fox",
  );
  TestValidator.equals(
    "a sentence is fingered key by key, in order",
    sentence.map((a: IAutoMovieMotionHumanHand.IAssignment): number => a.note),
    Array.from({ length: 19 }, (_: unknown, i: number): number => i),
  );
  TestValidator.predicate(
    "typing uses both hands",
    sentence.some(
      (a: IAutoMovieMotionHumanHand.IAssignment): boolean => a.side === "left",
    ) &&
      sentence.some(
        (a: IAutoMovieMotionHumanHand.IAssignment): boolean =>
          a.side === "right",
      ),
  );
  TestValidator.equals(
    "an upper-case key refuses on its key",
    refusal((): unknown => typed("aB")),
    {
      kind: "parameter",
      axis: "keystrokes[1].key",
      value: "B",
      feasible: null,
      reason:
        "the key is not one lower-case character printed on a US QWERTY key, nor the space bar",
      fix: 'name the unshifted key, one lower-case character, or " " for the space bar',
    },
  );
}

/* The refusal's structured feedback to the author. */
function refusal(
  run: () => unknown,
): Pick<
  IAutoMovieMotionHumanRefusal,
  "kind" | "axis" | "value" | "feasible" | "reason" | "fix"
> | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  if (refused === null) return null;
  const { kind, axis, value, feasible, reason, fix } = refused;
  return { kind, axis, value, feasible, reason, fix };
}

const TIPS: readonly IAutoMovieMotionHumanHand.DigitSurface[] = [
  "thumbTip",
  "indexTip",
  "middleTip",
  "ringTip",
  "littleTip",
];

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
