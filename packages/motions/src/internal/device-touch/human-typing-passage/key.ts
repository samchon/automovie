import type { IAutoMovieMotionHumanTypeText } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { PITCH as HUMAN_TYPING_PASSAGE_PITCH } from "./PITCH";
import { ROWS as HUMAN_TYPING_PASSAGE_ROWS } from "./ROWS";

/**
 * A key's centre in the keyboard's frame, metres: `x` toward the user's left,
 * `z` away from the user, the home row's middle at the origin.
 * Parameter key: A letter or a space.
 * Returns: The centre and the hand that presses it.
 * When the layout has no such key.
 */
export function key(key: string): IAutoMovieMotionHumanTypeText.IKeyResult {
  const k: string = key.toLowerCase();
  if (k === " ")
    return { at: { x: -1.5 * HUMAN_TYPING_PASSAGE_PITCH, y: 0, z: -2 * HUMAN_TYPING_PASSAGE_PITCH }, side: "right" };
  for (let row: number = 0; row < HUMAN_TYPING_PASSAGE_ROWS.length; row++) {
    const col: number = HUMAN_TYPING_PASSAGE_ROWS[row]!.keys.indexOf(k);
    if (col < 0) continue;

    // The home row's ten keys, `a` to `;`, centre between columns 4 and 5.
    const x: number = -((col + HUMAN_TYPING_PASSAGE_ROWS[row]!.stagger - 4.5) * HUMAN_TYPING_PASSAGE_PITCH);
    return {
      at: { x, y: 0, z: (1 - row) * HUMAN_TYPING_PASSAGE_PITCH },
      side: x > 0 ? "left" : "right",
    };
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "text",
    value: key,
    reason: `The keyboard has no key "${key}"; it types letters and spaces`,
    fix: "type letters and spaces only",
  });
}
