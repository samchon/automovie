import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/** Accumulate solved support impulses on the contacts that received them. */
export function commitXpbdArticulationSupport(
  held: AutoMovieEngineXpbdArticulation.IHeld,
): void {
  for (const record of held.records)
    if (record.normal) record.contact.velocityImpulse += record.impulse;
    else record.contact.tangentImpulse += record.impulse;
}
