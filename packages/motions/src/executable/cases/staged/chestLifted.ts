import { shoulders } from "../../../internal/expression/shoulders";
import type { playRows } from "./playRows";

/** Degrees of the chest ahead and of the shoulders up, such as those of a breath. */
export function chestLifted(chest: number, up: number): playRows.IShown {
  return { "chest.flexion": chest, ...shoulders({ up }) };
}
