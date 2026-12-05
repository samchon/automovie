import type { IROWSItem } from "./IROWSItem";

/**
 * The QWERTY letter rows from the top, each with its stagger in keys.
 */
export const ROWS: readonly IROWSItem[] = [
  { keys: "qwertyuiop", stagger: -0.25 },
  { keys: "asdfghjkl", stagger: 0 },
  { keys: "zxcvbnm", stagger: 0.5 },
];
