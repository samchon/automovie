import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartPressSites,
} from "@automovie/interface";

import { HUMAN_TOUCH_TYPING_COLUMNS } from "./HUMAN_TOUCH_TYPING_COLUMNS";

/**
 * Name the key, the hand and the finger of every character of a text.
 *
 * Every character is the keyboard's site of that name. One named hand presses
 * every key and leaves its fingers open.
 */
export function declareHumanTypedContacts(
  props: IAutoMovieMotionHumanHand.IPrepareTyping,
): IAutoMovieMotionHumanPartPressSites.IContact<never>[] {
  return [...props.text.toLowerCase()].map((
    character: string,
    index: number,
  ): IAutoMovieMotionHumanPartPressSites.IContact<never> => {
    const finger: (typeof HUMAN_TOUCH_TYPING_COLUMNS)[number] | undefined =
      HUMAN_TOUCH_TYPING_COLUMNS.find(
        ([, , , keys]: (typeof HUMAN_TOUCH_TYPING_COLUMNS)[number]): boolean =>
          keys.includes(character),
      );
    return {
      target: { type: "site", entity: props.keyboard, site: character },
      ...(props.hands !== undefined && props.hands !== "both"
        ? { side: props.hands }
        : finger === undefined
          ? {}
          : { side: finger[0], digit: finger[1] }),
      ...(props.pauseAfter?.key === index + 1
        ? { after: props.pauseAfter.duration }
        : {}),
    };
  });
}
