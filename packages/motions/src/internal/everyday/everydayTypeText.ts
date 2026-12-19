import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { key as typingKey } from "../device-touch/human-typing-passage/key";
import { EVERYDAY_TYPE_TEXT } from "./EVERYDAY_TYPE_TEXT";

/** Type a text for as long as the performer's keystrokes take. */
export function everydayTypeText(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams>,
): ReturnType<typeof EVERYDAY_TYPE_TEXT> {
  for (const character of context.params.text) {
    const placed: ReturnType<typeof typingKey> = typingKey(character);
    if (!placed.success) return placed;
  }
  const typed: IAutoMovieMotionHumanPartPressSites<"start"> =
    AutoMovieMotionHumanHand.type({ ...context.params, start: "start" });
  return EVERYDAY_TYPE_TEXT(context, {
    timing: {
      phases: [
        {
          name: "typing",
          length: { type: "operation", operation: typed },
          fixed: true,
          event: false,
        },
      ],
      names: { end: "relax" },
    },
    operands: [typed],
  });
}
