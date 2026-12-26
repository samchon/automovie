import type { IAutoMovieResolvedCoordinateUse } from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { rowError } from "./rowError";
import { weightOf } from "./weightOf";

/**
 * Let the joints of a wish that cannot be met count whole.
 *
 * A wish for one axis of a joint says nothing of its others. As long as it can be met, they serve it
 * at any cost. Where stronger wishes contradict it, that would turn a whole leg about its own length
 * to spare a knee a few degrees. So the others are then asked in the same rank to stay where they
 * are, and all axes of these joints share what is left.
 *
 * @param state A pose that meets every wish which is stronger than those for joints.
 * @returns The problem itself where the first missed rank asks for something else, or where its
 *   joints have no other axis.
 * @reference [mink](https://github.com/kevinzakka/mink): the posture task, one cost for every joint.
 * @reference [TSID](https://github.com/stack-of-tasks/tsid): `TaskJointPosture` below the contacts.
 */
export function keepPosture(problem: IPoseProblem, state: IPoseState): IPoseProblem {
  const { props: { staging }, ground, statements, ranks, bodies, bodyIndex } = problem;
  const first: number = state.misses.findIndex(({ most }, rank) => most > MET && ranks[rank]!.phase === 1);
  if (first < 0) return problem;
  const usesOf = (number: number): readonly IAutoMovieResolvedCoordinateUse[] =>
    ground.asks.get(number)!.flatMap(usesOfAsk);
  const own: readonly number[] = statements.filter((number) =>
    staging.statements[number]!.rank === ranks[first]!.rank && usesOf(number).length > 0,
  );
  if (state.rows[first]!.some((row) => Math.abs(rowError(row)) > MET && !own.includes(row.statement)))
    return problem;

  const unknownOf = (body: number, coordinate: number): number =>
    (bodyIndex?.get(body) ?? bodies.find((one) => one.body === body))?.columns[coordinate] ?? -1;
  const stated: ReadonlySet<number> = new Set(statements.flatMap((number) =>
    usesOf(number).flatMap(({ body, coordinates }) => Array.from(coordinates, (one) => unknownOf(body, one))),
  ));
  const weights: Map<number, number> = new Map();
  for (const number of own)
    for (const { body, coordinates } of usesOf(number)) {
      const { rig } = staging.bodies[body]!;
      for (const coordinate of coordinates) {
        const { link } = rig.coordinates[coordinate]!;
        if (link < 0) continue;
        const { first: from, count } = rig.links[link]!;
        for (let other: number = from; other < from + count; ++other) {
          const unknown: number = unknownOf(body, other);
          if (unknown >= 0 && !stated.has(unknown))
            weights.set(unknown, Math.max(weights.get(unknown) ?? 0, weightOf(staging, number)));
        }
      }
    }
  return weights.size === 0
    ? problem
    : { ...problem, posture: { rank: first, weights } };
}

function usesOfAsk(ask: StatementAsk): readonly IAutoMovieResolvedCoordinateUse[] {
  if (ask.type === "values") return ask.values.map(({ use }) => use);
  return ask.type === "measure" && ask.reader.type === "coordinate" ? [ask.reader.use] : [];
}
