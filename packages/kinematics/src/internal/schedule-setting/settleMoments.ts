import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";

import { muteStatement } from "../staging-opening/muteStatement";
import { arrivalGoal } from "../staging-reading/arrivalGoal";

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
  // Compare the planned moments. A cut can shorten a live interval independently.
  function atArrival({ statement, moments }: IAutoMovieResolvedStatement): boolean {
    if (statement.type !== "goal" || statement.when.type !== "interval" ||
        statement.when.to === null || statement.when.atCoincidence !== "moment") return false;
    const first: number = moments[0]!;
    const last: number = moments[1]!;
    return !isNever(first) && seconds[first] === seconds[last];
  }
  let bodiesChanged: boolean = false;
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    const body = staging.bodies[i]!;
    if (isNever(body.from) || isNever(body.to)) {
      bodiesChanged = true;
      break;
    }
  }
  let statementsChanged: boolean = false;
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const declared = staging.statements[i]!;
    if (
      isNever(declared.from) ||
      atArrival(declared) ||
      (taken !== undefined && declared.cuts.length > 0) ||
      (declared.statement.type === "instant" ? declared.to !== declared.from : isNever(declared.to))
    ) {
      statementsChanged = true;
      break;
    }
  }
  if (!bodiesChanged && !statementsChanged) return staging;
  const empty = new Int32Array(0);
  return {
    ...staging,
    bodies: !bodiesChanged
      ? staging.bodies
      : staging.bodies.map((body) => {
          if (isNever(body.from)) return { ...body, from: 1, to: 1 };
          return isNever(body.to) ? { ...body, to: 1 } : body;
        }),
    statements: !statementsChanged
      ? staging.statements
      : staging.statements.map((declared) => {
          if (isNever(declared.from)) {
            // Keep the number of an unreached event instant for the motion's clock table.
            // A cancelled action or a beat that a cut or the end left out has no instant of its own.
            const from = declared.statement.type === "instant" && declared.statement.at?.type === "event"
              ? declared.from
              : -1;
            return { ...muteStatement(declared), from, to: from, cuts: empty, moments: empty };
          }
          const one = taken === undefined || declared.cuts.length === 0
            ? declared
            : { ...declared, cuts: declared.cuts.filter(taken) };
          // What asks for nothing needs no time, and may not be refused for having none.
          if (one.statement.type === "instant")
            return one.to === one.from ? one : { ...one, to: one.from };
          if (atArrival(one)) return arrivalGoal(one);
          return isNever(one.to) ? { ...one, to: 1 } : one;
        }),
  };
}
