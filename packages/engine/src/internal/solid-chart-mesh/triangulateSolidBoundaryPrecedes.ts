import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";

/*
 * Equal keys keep the first supplied occurrence, preserving the weak-walk tie
 * premise.
 */
export function triangulateSolidBoundaryPrecedes(
  arc: number,
  tip: ITriangulateSolidBoundaryCorner,
  bestArc: number,
  bestId: number,
  bestLift: number,
): boolean {
  if (arc < bestArc) return true;
  if (arc > bestArc) return false;
  if (tip.id < bestId) return true;
  if (tip.id > bestId) return false;
  return tip.lift < bestLift;
}
