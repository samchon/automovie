import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/** A key with its width in pitches, and the character it types if it types one. */
type Key =
  | readonly [
      name: Exclude<
        AutoMovieArchetypeDesktopKeyboard.KeyName,
        AutoMovieArchetypeDesktopKeyboard.NamedKey
      >,
      width: number,
      character: AutoMovieArchetypeDesktopKeyboard.Key,
    ]
  | readonly [name: AutoMovieArchetypeDesktopKeyboard.NamedKey, width: number];

/** One row of keys, left to right. Each row is fifteen pitches wide. */
interface IKeyboardHardwareRow {
  /** Key rows from the home row toward the typist (`+Z`). */
  row: number;

  /** Its keys from the left edge of the block. */
  keys: readonly Key[];
}

/**
 * The main block of an ANSI US keyboard.
 *
 * The keys at the left edge stagger the rows: 1.5 key widths for Tab, 1.75 for
 * Caps Lock and 2.25 for the left Shift. The space bar is 6.25 wide after three
 * modifier keys of 1.25.
 *
 * @reference QMK Firmware 8c04f471f6ddb0aefb06230c090d297ef00cfdda,
 *   layouts/default/fullsize_ansi/info.json: the key widths of
 *   `LAYOUT_fullsize_ansi`.
 */
export const KEYBOARD_HARDWARE_ROWS: readonly IKeyboardHardwareRow[] = [
  {
    row: -2,
    keys: [
      ["backquote", 1, "`"],
      ["digit1", 1, "1"],
      ["digit2", 1, "2"],
      ["digit3", 1, "3"],
      ["digit4", 1, "4"],
      ["digit5", 1, "5"],
      ["digit6", 1, "6"],
      ["digit7", 1, "7"],
      ["digit8", 1, "8"],
      ["digit9", 1, "9"],
      ["digit0", 1, "0"],
      ["minus", 1, "-"],
      ["equal", 1, "="],
      ["backspace", 2],
    ],
  },
  {
    row: -1,
    keys: [
      ["tab", 1.5],
      ["q", 1, "q"],
      ["w", 1, "w"],
      ["e", 1, "e"],
      ["r", 1, "r"],
      ["t", 1, "t"],
      ["y", 1, "y"],
      ["u", 1, "u"],
      ["i", 1, "i"],
      ["o", 1, "o"],
      ["p", 1, "p"],
      ["bracketLeft", 1, "["],
      ["bracketRight", 1, "]"],
      ["backslash", 1.5, "\\"],
    ],
  },
  {
    row: 0,
    keys: [
      ["capsLock", 1.75],
      ["a", 1, "a"],
      ["s", 1, "s"],
      ["d", 1, "d"],
      ["f", 1, "f"],
      ["g", 1, "g"],
      ["h", 1, "h"],
      ["j", 1, "j"],
      ["k", 1, "k"],
      ["l", 1, "l"],
      ["semicolon", 1, ";"],
      ["quote", 1, "'"],
      ["enter", 2.25],
    ],
  },
  {
    row: 1,
    keys: [
      ["shiftLeft", 2.25],
      ["z", 1, "z"],
      ["x", 1, "x"],
      ["c", 1, "c"],
      ["v", 1, "v"],
      ["b", 1, "b"],
      ["n", 1, "n"],
      ["m", 1, "m"],
      ["comma", 1, ","],
      ["period", 1, "."],
      ["slash", 1, "/"],
      ["shiftRight", 2.75],
    ],
  },
  {
    row: 2,
    keys: [
      ["controlLeft", 1.25],
      ["metaLeft", 1.25],
      ["altLeft", 1.25],
      ["space", 6.25, " "],
      ["altRight", 1.25],
      ["metaRight", 1.25],
      ["menu", 1.25],
      ["controlRight", 1.25],
    ],
  },
];
