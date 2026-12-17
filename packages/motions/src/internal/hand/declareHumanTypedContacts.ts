import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartPressSites,
} from "@automovie/interface";

import { HUMAN_KEYBOARD_KEYS } from "./HUMAN_KEYBOARD_KEYS";
import type { IHumanKeyboardKey } from "./IHumanKeyboardKey";

/**
 * Name the key of every character of a text.
 *
 * A letter or a space lies at its place from the keyboard's `homeRow`. Any other
 * character is the keyboard's site of that name.
 */
export function declareHumanTypedContacts(
  props: IAutoMovieMotionHumanHand.IPrepareTyping,
): IAutoMovieMotionHumanPartPressSites.IContact<never>[] {
  return [...props.text.toLowerCase()].map((
    character: string,
    index: number,
  ): IAutoMovieMotionHumanPartPressSites.IContact<never> => {
    const key: IHumanKeyboardKey | undefined = HUMAN_KEYBOARD_KEYS[character];
    return {
      target: key === undefined
        ? { type: "site", entity: props.keyboard, site: character }
        : {
            type: "offset",
            of: { type: "site", entity: props.keyboard, site: "homeRow" },
            transform: {
              position: { x: key.x, y: 0, z: key.z },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
      ...(props.hands !== undefined && props.hands !== "both"
        ? { side: props.hands }
        : key === undefined
          ? {}
          : { side: key.side }),
      ...(props.pauseAfter?.key === index
        ? { after: props.pauseAfter.duration }
        : {}),
    };
  });
}
