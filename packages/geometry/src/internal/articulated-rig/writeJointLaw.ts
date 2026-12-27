import type { IAutoMovieRigCoupling } from "@automovie/interface";

import type { IJointLaw } from "./IJointLaw";

/**
 * State the law of a joint as a coupling of a rig: a table of one leader as it is, and
 * anything else as a sum of 0 with the follower first. A term that gives nothing is none.
 *
 * @param id Id of the coupling.
 * @param holds States that the gear bears what pushes the follower.
 */
export function writeJointLaw(
  id: string, { id: of, terms }: IJointLaw, holds: boolean,
): IAutoMovieRigCoupling {
  const [first, ...others] = terms;
  if (first?.type === "table" && first.times === undefined && !others.length)
    return { type: "table", id, leader: { of: first.id }, follower: { of }, rows: first.table, ...(holds && { holds: true }) };
  return {
    type: "sum",
    id,
    terms: [
      { coordinate: { of }, factor: 1 },
      ...terms.filter((term) => term.type === "table" || term.ratio !== 0).map((
        term,
      ) => ({
        coordinate: { of: term.id },
        ...(term.type === "ratio"
          ? { factor: 0 - term.ratio }
          : { factor: -1, table: { rows: term.table.map((
            { leader, follower },
          ) => ({ at: leader, value: follower })) } }),
        ...(term.times !== undefined && { times: { of: term.times } }),
      })),
    ],
    range: { least: 0, most: 0 },
    ...(holds && { holds: { of } }),
  };
}
