/** Columns relative to the centre and rows back from the front of the keypad. */
export const TERMINAL_KEYS = {
  digits: [
    { digit: 1, column: -1, back: 4 },
    { digit: 2, column: 0, back: 4 },
    { digit: 3, column: 1, back: 4 },
    { digit: 4, column: -1, back: 3 },
    { digit: 5, column: 0, back: 3 },
    { digit: 6, column: 1, back: 3 },
    { digit: 7, column: -1, back: 2 },
    { digit: 8, column: 0, back: 2 },
    { digit: 9, column: 1, back: 2 },
    { digit: 0, column: 0, back: 1 },
  ],
  commands: [
    { id: "pinCancel", column: -1, back: 1, color: "cancel" },
    { id: "pinEnter", column: 1, back: 1, color: "enter" },
  ],
} as const;
