import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "./IMassGroup";
import { isAloft } from "./isAloft";

/**
 * Find the free intervals whose two supports can place the mass before solving
 * the joints. A change of support alone is no flight. A release without a
 * catch and a group that carries another body keep their own boundary laws.
 * Bodies that touch each other in the air fly on.
 */
export function supportFlights(
  timed: ITimed,
  { body, phases }: Pick<IMassGroup, "body" | "phases">,
): readonly IFlight[] {
  const flights: IFlight[] = [];
  let before: IMassGroup.IPhase | undefined;
  for (const phase of phases) {
    if (phase.bodies.length !== 1 || phase.burdens.length !== 0) {
      before = undefined;
      continue;
    }
    if (phase.contacts.length !== 0) {
      if (before !== undefined && before.interval.end < phase.interval.start)
        flights.push({ before, after: phase });
      before = phase;
    } else if (
      before !== undefined &&
      !timed.holders.some((one) => one.body === body && one.phase === phase.phase && one.relations.length === 0) &&
      !isAloft(timed, body, phase.phase)
    )
      before = undefined;
  }
  return flights;
}

/** The two supports on either side of an uninterrupted flight of one body. */
interface IFlight {
  readonly before: IMassGroup.IPhase;
  readonly after: IMassGroup.IPhase;
}
