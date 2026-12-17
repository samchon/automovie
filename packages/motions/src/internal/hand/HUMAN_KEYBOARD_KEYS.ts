import type { IROWSItem } from "../device-touch/human-typing-passage/IROWSItem";
import { PITCH } from "../device-touch/human-typing-passage/PITCH";
import { ROWS } from "../device-touch/human-typing-passage/ROWS";
import type { IHumanKeyboardKey } from "./IHumanKeyboardKey";

/**
 * The letters and the space bar of a QWERTY keyboard, whose keys lie 19.05 mm
 * apart (ISO/IEC 9995).
 *
 * The ten keys from `a` to `;` centre on the home row's middle. The right hand
 * presses the space bar, two rows nearer the typist.
 */
export const HUMAN_KEYBOARD_KEYS: Readonly<Record<string, IHumanKeyboardKey>> =
  Object.fromEntries([
    [" ", { x: 1.5 * PITCH, z: 2 * PITCH, side: "right" }],
    ...ROWS.flatMap((
      { keys, stagger }: IROWSItem,
      row: number,
    ): [string, IHumanKeyboardKey][] =>
      [...keys].map((letter: string, column: number): [string, IHumanKeyboardKey] => {
        const x: number = (column + stagger - 4.5) * PITCH;
        return [
          letter,
          { x, z: (row - 1) * PITCH, side: x < 0 ? "left" : "right" },
        ];
      })),
  ]);
