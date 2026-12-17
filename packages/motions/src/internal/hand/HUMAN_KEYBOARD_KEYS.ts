import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IROWSItem } from "../device-touch/human-typing-passage/IROWSItem";
import { PITCH } from "../device-touch/human-typing-passage/PITCH";
import { ROWS } from "../device-touch/human-typing-passage/ROWS";

/**
 * The centres of the letters and the space bar of a QWERTY keyboard in the frame
 * of its `homeRow`, whose +X is the typist's right and +Z points at the typist.
 * The keys lie 19.05 mm apart (ISO/IEC 9995).
 *
 * The ten keys from `a` to `;` centre on the home row's middle, and the space bar
 * lies two rows nearer the typist.
 */
export const HUMAN_KEYBOARD_KEYS: Readonly<Record<string, IAutoMovieVector3>> =
  Object.fromEntries([
    [" ", { x: 1.5 * PITCH, y: 0, z: 2 * PITCH }],
    ...ROWS.flatMap((
      { keys, stagger }: IROWSItem,
      row: number,
    ): [string, IAutoMovieVector3][] =>
      [...keys].map((letter: string, column: number): [string, IAutoMovieVector3] => [
        letter,
        { x: (column + stagger - 4.5) * PITCH, y: 0, z: (row - 1) * PITCH },
      ])),
  ]);
