import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_KEYBOARD_KEYS } from "./HUMAN_KEYBOARD_KEYS";
import { HUMAN_TOUCH_TYPING_COLUMNS } from "./HUMAN_TOUCH_TYPING_COLUMNS";

/**
 * Name the key, the hand and the finger of every character of a text.
 *
 * A letter or a space lies at its place from the keyboard's `homeRow`. Any other
 * character is the keyboard's site of that name. One named hand presses every
 * key and leaves its fingers open.
 */
export function declareHumanTypedContacts(
  props: IAutoMovieMotionHumanHand.IPrepareTyping,
): IAutoMovieMotionHumanPartPressSites.IContact<never>[] {
  return [...props.text.toLowerCase()].map((
    character: string,
    index: number,
  ): IAutoMovieMotionHumanPartPressSites.IContact<never> => {
    const position: IAutoMovieVector3 | undefined = HUMAN_KEYBOARD_KEYS[character];
    const finger: (typeof HUMAN_TOUCH_TYPING_COLUMNS)[number] | undefined =
      HUMAN_TOUCH_TYPING_COLUMNS.find(
        ([, , , keys]: (typeof HUMAN_TOUCH_TYPING_COLUMNS)[number]): boolean =>
          keys.includes(character),
      );
    return {
      target: position === undefined
        ? { type: "site", entity: props.keyboard, site: character }
        : {
            type: "offset",
            of: { type: "site", entity: props.keyboard, site: "homeRow" },
            transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
      ...(props.hands !== undefined && props.hands !== "both"
        ? { side: props.hands }
        : finger === undefined
          ? {}
          : { side: finger[0], digit: finger[1] }),
      ...(props.pauseAfter?.key === index
        ? { after: props.pauseAfter.duration }
        : {}),
    };
  });
}
