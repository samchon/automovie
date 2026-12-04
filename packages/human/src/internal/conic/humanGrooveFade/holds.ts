import type { IGroove } from "./IGroove";
import { admit } from "./admit";

export function holds(groove: IGroove): boolean {
  admit(groove);
  return groove.depth <= groove.half * groove.turn;
}
