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
 * What stronger ranks miss does not matter. Their order keeps them from losing anything to it, and a
 * contact or a mass that is a hair off would otherwise let the leg turn again.
 *
 * @param state The rows of a pose, and what the ranks miss there or promise to miss after a step from it.
 * @param predicted When judging a step, its errors per row, with the room before the pose ranks.
 * @returns The problem itself where no rank misses a wish for a joint, or where these joints have no
 *   other axis.
 * @reference [mink](https://github.com/kevinzakka/mink): the posture task, one cost for every joint.
 * @reference [TSID](https://github.com/stack-of-tasks/tsid): `TaskJointPosture` below the contacts.
 */
export function keepPosture(
  problem: IPoseProblem,
  state: Pick<IPoseState, "misses" | "rows">,
  predicted?: readonly Float64Array[],
): IPoseProblem {
  const { props: { staging }, ground, statements, ranks, bodies, bodyIndex } = problem;
  // A pair of solids can count for a statement that is not asked here.
  const usesOf = (number: number): readonly IAutoMovieResolvedCoordinateUse[] =>
    ground.asks.get(number)?.flatMap(usesOfAsk) ?? [];
  const missed: number = state.misses.findIndex(({ most }, rank) =>
    most > MET && ranks[rank]!.phase === 1 &&
      state.rows[rank]!.some((row, index) =>
        Math.abs(predicted === undefined ? rowError(row) : predicted[rank + 1]![index]!) > MET && usesOf(row.statement).length > 0),
  );
  if (missed < 0) return problem;
  const own: readonly number[] = statements.filter((number) =>
    staging.statements[number]!.rank === ranks[missed]!.rank && usesOf(number).length > 0,
  );

  const unknownOf = (body: number, coordinate: number): number =>
    (bodyIndex?.get(body) ?? bodies.find((one) => one.body === body))?.columns[coordinate] ?? -1;
  const stated: ReadonlySet<number> = new Set(statements.flatMap((number) =>
    usesOf(number).flatMap(({ body, coordinates }) => Array.from(coordinates, (one) => unknownOf(body, one))),
  ));
  const weights: Map<number, number> = new Map();
  const joints: Set<number> = new Set();
  for (const number of own)
    for (const { body, coordinates } of usesOf(number)) {
      const { rig } = staging.bodies[body]!;
      for (const coordinate of coordinates) {
        const { link } = rig.coordinates[coordinate]!;
        if (link < 0) continue;
        const { first: from, count } = rig.links[link]!;
        for (let other: number = from; other < from + count; ++other) {
          const unknown: number = unknownOf(body, other);
          if (unknown >= 0) joints.add(unknown);
          if (unknown >= 0 && !stated.has(unknown))
            weights.set(unknown, Math.max(weights.get(unknown) ?? 0, weightOf(staging, number)));
        }
      }
    }
  return weights.size === 0
    ? problem
    : { ...problem, posture: { rank: missed, weights, joints } };
}

function usesOfAsk(ask: StatementAsk): readonly IAutoMovieResolvedCoordinateUse[] {
  if (ask.type === "values") return ask.values.map(({ use }) => use);
  return ask.type === "measure" && ask.reader.type === "coordinate" ? [ask.reader.use] : [];
}
