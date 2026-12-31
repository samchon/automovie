import { EXP_MAX } from "./EXP_MAX";
import { EXP_NEG_TABLE } from "./EXP_NEG_TABLE";
import { EXP_SCALE } from "./EXP_SCALE";

/** Approximate exp(-x) with a cubic correction to {@link EXP_NEG_TABLE}. Clamp to one at or below zero and to zero from 16. */
export function fastExpNeg(x: number): number {
  if (x <= 0) return 1;
  if (x >= EXP_MAX) return 0;
  const s: number = x * EXP_SCALE;
  const k: number = s | 0;
  const r: number = (k - s) / EXP_SCALE;
  return EXP_NEG_TABLE[k]! * (1 + r * (1 + r * (0.5 + r * (1 / 6))));
}
