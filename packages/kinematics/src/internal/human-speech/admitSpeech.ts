import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpeechLine,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";

/** Refuse a line whose visemes, words or phrases do not run in order inside it. */
export function admitSpeech(
  speech: Context.IData<IAutoMovieMotionSpeechLine>,
  path: readonly (string | number)[],
): Registry.IRelative<string> | null {
  const { line, ranges, words, phrases } = speech;
  function refuse(
    field: string,
    index: number,
    value: number,
    expected: string,
    reason: string,
  ): Registry.IRelative<string> {
    return motionFinding(
      "motion.speech",
      "timing",
      [...path, field, index],
      value,
      expected,
      `Line "${line}" ${reason}`,
      "Take the ranges, words and phrases from one timing of the line.",
    );
  }
  const opening: number = ranges[0]!.startFrame;
  let closing: number = opening;
  for (const [i, { startFrame, endFrame }] of ranges.entries()) {
    if (startFrame < closing || endFrame <= startFrame)
      return refuse("ranges", i, startFrame, "visemes in order without overlap",
        "has a viseme that is empty or begins inside the one before it.");
    closing = endFrame;
  }
  for (const [field, rows] of [
    ["words", words],
    ["phrases", phrases],
  ] as const) {
    let previous: number = opening;
    for (const [i, row] of rows.entries()) {
      if (
        row.startFrame < previous ||
        row.endFrame <= row.startFrame ||
        row.endFrame > closing
      )
        return refuse(field, i, row.startFrame, "spans in order inside the line's visemes",
          `has one of its ${field} out of order or outside its visemes.`);
      previous = row.endFrame;
    }
  }
  for (const [i, { text, startFrame, endFrame, stress }] of words.entries())
    if (stress && (stress.frame < startFrame || stress.frame > endFrame))
      return refuse("words", i, stress.frame, "an accent inside its word", `accents "${text}" outside the word.`);
  return null;
}
