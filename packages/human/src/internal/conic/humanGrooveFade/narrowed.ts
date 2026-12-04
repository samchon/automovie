import type { IGroove } from "./IGroove";
import { admit } from "./admit";

export function narrowed(groove: IGroove, q: number): IGroove {
  admit(groove);
  if (q <= 0 || q > 1) throw new Error("groove fade: a width share lies in (0, 1]");
  return {
    half: groove.half * q,
    depth: groove.depth * q * q,
    turn: groove.turn * q,
  };
}
