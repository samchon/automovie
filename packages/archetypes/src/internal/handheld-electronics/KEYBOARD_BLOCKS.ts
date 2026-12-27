import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

type Block = AutoMovieArchetypeDesktopKeyboard.IKeyBlock;

/**
 * The blocks of the standard full-size ANSI 104-key US keyboard layout, each
 * where it stands beside the main one.
 *
 * The keys at the left edge stagger the rows of the main block: 1.5 key widths
 * for Tab, 1.75 for Caps Lock and 2.25 for the left Shift. The space bar is
 * 6.25 wide after three modifier keys of 1.25. Key names follow the legends
 * printed on a standard US ANSI 104-key keyboard.
 */
export const KEYBOARD_BLOCKS: Readonly<
  Record<AutoMovieArchetypeDesktopKeyboard.BlockName, readonly Block[]>
> = {
  main: [
    {
      left: 0,
      rows: [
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
      ],
    },
  ],
  functions: [
    { left: 0, rows: [{ row: -3.25, keys: [["escape", 1]] }] },
    {
      left: 2,
      rows: [
        {
          row: -3.25,
          keys: [
            ["f1", 1],
            ["f2", 1],
            ["f3", 1],
            ["f4", 1],
          ],
        },
      ],
    },
    {
      left: 6.5,
      rows: [
        {
          row: -3.25,
          keys: [
            ["f5", 1],
            ["f6", 1],
            ["f7", 1],
            ["f8", 1],
          ],
        },
      ],
    },
    {
      left: 11,
      rows: [
        {
          row: -3.25,
          keys: [
            ["f9", 1],
            ["f10", 1],
            ["f11", 1],
            ["f12", 1],
          ],
        },
      ],
    },
  ],
  system: [
    {
      left: 15.25,
      rows: [
        {
          row: -3.25,
          keys: [
            ["printScreen", 1],
            ["scrollLock", 1],
            ["pause", 1],
          ],
        },
      ],
    },
  ],
  navigation: [
    {
      left: 15.25,
      rows: [
        {
          row: -2,
          keys: [
            ["insert", 1],
            ["home", 1],
            ["pageUp", 1],
          ],
        },
        {
          row: -1,
          keys: [
            ["delete", 1],
            ["end", 1],
            ["pageDown", 1],
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      left: 15.25,
      rows: [
        { row: 1, left: 1, keys: [["arrowUp", 1]] },
        {
          row: 2,
          keys: [
            ["arrowLeft", 1],
            ["arrowDown", 1],
            ["arrowRight", 1],
          ],
        },
      ],
    },
  ],
  keypad: [
    {
      left: 18.5,
      rows: [
        {
          row: -2,
          keys: [
            ["numLock", 1],
            ["numpadDivide", 1],
            ["numpadMultiply", 1],
            ["numpadSubtract", 1],
          ],
        },
        {
          row: -1,
          keys: [
            ["numpad7", 1],
            ["numpad8", 1],
            ["numpad9", 1],
          ],
        },
        { row: -0.5, left: 3, depth: 2, keys: [["numpadAdd", 1]] },
        {
          row: 0,
          keys: [
            ["numpad4", 1],
            ["numpad5", 1],
            ["numpad6", 1],
          ],
        },
        {
          row: 1,
          keys: [
            ["numpad1", 1],
            ["numpad2", 1],
            ["numpad3", 1],
          ],
        },
        { row: 1.5, left: 3, depth: 2, keys: [["numpadEnter", 1]] },
        {
          row: 2,
          keys: [
            ["numpad0", 2],
            ["numpadDecimal", 1],
          ],
        },
      ],
    },
  ],
};
