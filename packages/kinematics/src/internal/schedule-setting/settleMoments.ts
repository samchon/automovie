import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { muteStatement } from "../staging-opening/muteStatement";

/**
 * A staging as it is played once its moments have their seconds.
 *
 * What begins at a moment that never comes does not happen, and a body that would begin there
 * is never there. What waits for such a moment to end lasts to the end of the staging. So no
 * later part meets a statement or a body whose begin or end never comes.
 *
 * @param seconds The second of each moment, `Infinity` for one that never comes.
 * @param taken Which cuts already hold in a plan before the next decision. Absent, all hold.
 */
export function settleMoments(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  taken?: (moment: number) => boolean,
): IAutoMovieResolvedStaging {
  const isNever = (moment: number): boolean => seconds[moment] === Infinity;
  return {
    ...staging,
    bodies: staging.bodies.map((body) => {
      if (isNever(body.from)) return { ...body, from: 1, to: 1 };
      return isNever(body.to) ? { ...body, to: 1 } : body;
    }),
    statements: staging.statements.map((declared) => {
      if (isNever(declared.from))
        return { ...muteStatement(declared), from: -1, to: -1, cuts: new Int32Array(0), moments: new Int32Array(0) };
      const one = taken === undefined || declared.cuts.length === 0
        ? declared
        : { ...declared, cuts: declared.cuts.filter(taken) };
      // What asks for nothing needs no time, and may not be refused for having none.
      if (one.statement.type === "instant")
        return one.to === one.from ? one : { ...one, to: one.from };
      return isNever(one.to) ? { ...one, to: 1 } : one;
    }),
  };
}
