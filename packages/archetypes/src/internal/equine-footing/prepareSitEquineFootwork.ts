import type { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { preparePitchEquineBankArchetype } from "../equine-body-placement/preparePitchEquineBankArchetype";
import { preparePitchEquineEdge } from "../equine-body-placement/preparePitchEquineEdge";

import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";

/**
 * The trunk's pitch a technique adds at a film second, degrees, positive
 * nose-down: a bank slide sits the horse back on its haunches by
 * `AutoMovieArchetypeEquineBank.SIT`, and a bank face's edges pitch the trunk
 * along its support as it crosses them (`EquineEdge`).
 * @param plan The admitted technique plan.
 * @returns Reader of the film second: the pitch, zero outside a slide.
 */
export function prepareSitEquineFootwork(plan: IEquineFootworkPlan): (t: number) => number {
  const pitch: (t: number) => number = preparePitchEquineBankArchetype(
    plan.bank,
  );
  const edged: ((distance: number) => number) | undefined =
    plan.edges.length === 0 ? undefined : preparePitchEquineEdge(plan.edges);
  return (t: number): number =>
    pitch(t) + (edged === undefined ? 0 : edged(plan.distance(t)));
}
