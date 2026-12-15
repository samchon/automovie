import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

/** Accumulate solved support impulses on the contacts that received them. */
export function commitXpbdArticulationSupport(
  held: AutoMovieCoreXpbdArticulation.IHeld,
): void {
  for (const record of held.records)
    if (record.normal) record.contact.velocityImpulse += record.impulse;
    else record.contact.tangentImpulse += record.impulse;
}
