import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { statedCosts } from "./statedCosts";

/**
 * Compare the departure costs of repeated targets of one movement.
 * Keep the order of overlapping bases. The last cost of a joint wins.
 */
export function prepareCostComparison(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
): (body: number, coordinates: Int32Array, from: number, to: number) => boolean {
  type Base = IAutoMovieMotionInterval & { readonly number: number };
  let byBody: Map<number, Base[]> | undefined;
  return (body, coordinates, from, to) => {
    if (!byBody) {
      byBody = new Map();
      for (const [number, { statement, bodies }] of staging.statements.entries()) {
        if (statement.type !== "base" || !statement.correction?.costs?.length) continue;
        const base = { number, ...statementInterval(staging, seconds, number) };
        const prior = byBody.get(bodies[0]!);
        if (prior) prior.push(base);
        else byBody.set(bodies[0]!, [base]);
      }
    }
    const bases = byBody.get(body);
    if (!bases?.some(({ start, end }) =>
      (start <= from && from <= end) !== (start <= to && to <= end))) return true;
    const costsAt = (time: number): ReadonlyMap<number, number> => statedCosts(
      staging,
      bases.filter(({ start, end }) => start <= time && time <= end).map(({ number }) => number),
      body,
    );
    const prior = costsAt(from);
    const current = costsAt(to);
    return coordinates.every((one) => Object.is(prior.get(one), current.get(one)));
  };
}
