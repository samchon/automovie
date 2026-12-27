import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedCoordinateUse } from "@automovie/interface";

import { takeStaged } from "../staged-answers/takeStaged";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { placeOfAsk } from "./placeOfAsk";
import { provePlace } from "./provePlace";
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
  const { ground, ranks } = problem;
  // A pair of solids can count for a statement that is not asked here.
  const usesOf = (number: number): readonly IAutoMovieResolvedCoordinateUse[] =>
    ground.asks.get(number)?.flatMap(usesOfAsk) ?? [];
  const missed: number = state.misses.findIndex(({ most }, rank) =>
    most > MET && ranks[rank]!.phase === 1 &&
      state.rows[rank]!.some((row, index) =>
        Math.abs(predicted === undefined ? rowError(row) : predicted[rank + 1]![index]!) > MET && usesOf(row.statement).length > 0),
  );
  return missed < 0 ? problem : shareRank(problem, missed, usesOf);
}

export namespace keepPosture {
  /**
   * At full extension a turn has no first derivative along the chain.
   * Check the first missed pin once with the weaker keys held fixed.
   * A contradiction here changes only the cost of the weaker rank.
   * It never proves the pin unreachable with those joints free.
   */
  export function beforeFold(
    problem: IPoseProblem,
    state: IPoseState,
    open: number,
  ): IPoseProblem {
    const { ranks, bodies, ground } = problem;
    if (open < 0 || ranks[open]!.phase !== 1 || ranks[open +
      1]?.phase !== 1)
      return problem;
    const rows = state.rows[open]!;
    const ask = rows.find(
      (row) => row.unit === "m" && Math.abs(rowError(row)) > 1,
    )?.ask;
    if (ask === undefined) return problem;
    const pin = placeOfAsk(ask);
    if (pin === null || pin.a.type !== "fixed" || pin.a.body >= 0 ||
      pin.b.type !== "fixed" || pin.extent !== null) return problem;
    const { body, transform } = pin.b;
    const own = problem.bodyIndex?.get(body) ??
      bodies.find((one) => one.body === body);
    if (!own || own.root) return problem;
    const rank = state.rows.findIndex((group, index) =>
      index > open && ranks[index]!.phase === 1 && group.some(({ key, ask }) =>
        key?.use.body === body || (ask?.type === "measure" && ask.reader.type === "coordinate" && ask.reader.use.body === body)));
    if (rank < 0 || state.misses[rank]!.most > MET) return problem;
    let columns: Int32Array | undefined;
    let angle = 0;
    for (const row of state.rows[rank]!) {
      if (row.lower !== 0 || row.upper !== 0 || row.unit !== "deg") continue;
      const use = row.key?.use ?? (row.ask?.type === "measure" && row.ask.reader.type === "coordinate"
        ? row.ask.reader.use : undefined);
      if (use?.body !== body || use.coordinates.length !== 1) continue;
      const coordinate = use.coordinates[0]!;
      if (own.columns[coordinate]! < 0) continue;
      columns ??= own.columns.slice();
      columns[coordinate] = -1;
      angle += row.tolerance;
    }
    if (
      !columns ||
      own.rig.coordinates.some(({ motion }) => motion === "slide")
    )
      return problem;
    const held = { ...own, columns };
    const positional = rows.filter(
      (row) => row.ask === ask && row.unit === "m" && !row.implied,
    );
    if (positional.length !== 3) return problem;
    // A turn within its tolerance can move the pin by at most the
    // length of the arc. Allow that and all three position tolerances.
    const arm = own.reach + AutoMovieGeometryVector3.length(transform.position);
    const room = arm * angle * (Math.PI / 180) +
      Math.sqrt(positional.reduce((sum, { tolerance }) => sum + tolerance * tolerance, 0));
    const proof = takeStaged(
      provePlace(
        { ...problem, bodies: [held], bodyIndex: new Map([[body, held]]) },
        state.scene,
        { ...pin, turned: null },
        positional,
      ),
      problem.findings,
    );
    if (proof === null || proof.remains.value <= room) return problem;
    return shareRank(
      problem,
      rank,
      (number) => ground.asks.get(number)?.flatMap(usesOfAsk) ?? [],
    );
  }
}

function shareRank(
  problem: IPoseProblem,
  missed: number,
  usesOf: (number: number) => readonly IAutoMovieResolvedCoordinateUse[],
): IPoseProblem {
  const { props: { staging }, statements, ranks, bodies, bodyIndex } = problem;
  const own: readonly number[] = statements.filter((number) =>
    staging.statements[number]!.rank === ranks[missed]!.rank && usesOf(number).length > 0,
  );

  const unknownOf = (body: number, coordinate: number): number =>
    (bodyIndex?.get(body) ??
      bodies.find((one) => one.body === body))?.columns[coordinate] ??
      -1;
  const stated: ReadonlySet<number> = new Set(
    statements.flatMap((number) =>
      usesOf(number).flatMap(({ body, coordinates }) =>
        Array.from(coordinates, (one) => unknownOf(body, one)),
      ),
    ),
  );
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

function usesOfAsk(
  ask: StatementAsk,
): readonly IAutoMovieResolvedCoordinateUse[] {
  if (ask.type === "values") return ask.values.map(({ use }) => use);
  return ask.type === "measure" && ask.reader.type === "coordinate"
    ? [ask.reader.use]
    : [];
}
