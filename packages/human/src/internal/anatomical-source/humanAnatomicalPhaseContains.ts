import type { IHumanLoftDomain } from "./IHumanLoftDomain";

/**
 * Compare angles along the declared direction. A full turn includes both
 * seam representatives. Keep the original angle for the physical evaluator.
 */
export function humanAnatomicalPhaseContains(
  domain: IHumanLoftDomain,
  angle: number,
): boolean {
  if (!Number.isFinite(angle)) return false;
  const { phase, orientation }: IHumanLoftDomain = domain;
  const turn: number = 2 * Math.PI;
  const arc: number = orientation * (phase[1] - phase[0]);
  if (Math.abs(arc) === turn) return true;
  const distance: number = (orientation * (angle - phase[0])) % turn;
  return (distance < 0 ? turn + distance : distance) <=
    (arc < 0 ? turn + arc : arc);
}
