import type { IGroove } from "./IGroove";
import { admit } from "./admit";

export function admitted(groove: IGroove): boolean {
  admit(groove);
  return groove.depth < groove.half * Math.tan(groove.turn);
}
