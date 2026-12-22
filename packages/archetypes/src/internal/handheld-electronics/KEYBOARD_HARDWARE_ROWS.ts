/**
 * One run of keys along a row of a US keyboard. `row` counts key rows from the
 * home row toward the typist (`+Z`), and `first` is the first key's centre along
 * `+X` from the middle of the home row's ten keys, `a` to `;`. Both are in key
 * pitches; each further key of `keys` lies one pitch on.
 */
interface IKeyboardHardwareRow {
  /** The keys of the run, left to right, one character each. */
  keys: string;

  /** Key rows from the home row toward the typist. */
  row: number;

  /** The first key's centre from the home row's middle, in key pitches. */
  first: number;
}

/**
 * The keys of an ANSI US keyboard and where each sits.
 *
 * The keys at the left edge stagger the rows: 1.5 key widths for Tab, 1.75 for
 * Caps Lock and 2.25 for the left Shift. The `\` key is 1.5 wide, and the space
 * bar is 6.25 wide after three modifier keys of 1.25.
 *
 * @reference QMK Firmware 8c04f471f6ddb0aefb06230c090d297ef00cfdda,
 *   layouts/default/fullsize_ansi/info.json: the key widths of
 *   `LAYOUT_fullsize_ansi`.
 */
export const KEYBOARD_HARDWARE_ROWS: readonly IKeyboardHardwareRow[] = [
  { row: -2, first: -6.25, keys: "`1234567890-=" },
  { row: -1, first: -4.75, keys: "qwertyuiop[]" },
  { row: -1, first: 7.5, keys: "\\" },
  { row: 0, first: -4.5, keys: "asdfghjkl;'" },
  { row: 1, first: -4, keys: "zxcvbnm,./" },
  { row: 2, first: 0.125, keys: " " },
];
