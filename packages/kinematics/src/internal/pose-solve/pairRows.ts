import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { bodyOfSolid } from "../statement-measuring/bodyOfSolid";
import { boundSolids } from "../statement-measuring/boundSolids";
import { readSolids } from "../statement-measuring/readSolids";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { poseRow } from "./poseRow";
import { weightOf } from "./weightOf";

/**
 * The rows of all pairs of solids, from the places of one pose.
 *
 * A pair keeps its gap and the slack above it. Where a statement bounds the distance of two
 * bodies, all pairs that name it are read exactly, because the nearest of them is that
 * distance. Any other pair that is farther from its gap than one step can bring it gives no
 * row in this round.
 */
export function pairRows(
  { props, ground, statements, bodies, freedoms }: IPoseProblem,
  scene: IMeasuringScene,
  findings: StagedFinding[],
): readonly IRankedRow[] {
  const { solids, staging } = props;
  if (solids === null) return [];
  const { pairs, slack, first } = solids;
  const found: IRankedRow[] = [];
  const add = (row: IComparedRow): void => {
    const { statement, rank, pair } = pairs[row.pair]!;
    if (statement !== null) {
      found.push({
        rank,
        row: poseRow(freedoms, row, {
          statement,
          weight: weightOf(staging, statement),
        }),
      });
      return;
    }
    // Only the shared margin asks for it, so the link stands for it in a report.
    const body: number = bodyOfSolid(first, pair.a);
    const { id, rig } = staging.bodies[body]!;
    const limit: IAutoMovieStagingOpponentLimit = {
      type: "limit",
      body: id,
      part: rig.links[pair.a - first[body]!]!.id,
      field: "margin",
      limit: { value: pair.gap, unit: "m" },
    };
    found.push({ rank, row: poseRow(freedoms, row, { statement: -1, limit }) });
  };
  const gapOf = (pair: number): number => pairs[pair]!.pair.gap;

  const bounded: Map<number, { readonly asked: IAskedRange; readonly tolerance: number }> = new Map();
  for (const number of statements)
    for (const ask of ground.asks.get(number)!)
      if (ask.type === "solids" && ask.asked !== null)
        bounded.set(number, { asked: ask.asked, tolerance: ask.tolerance });
  // Bucket explicit bounded pairs and remaining kept pairs in a single O(P) scan.
  const byBounded: Map<number, number[]> = new Map();
  const kept: number[] = [];
  for (let pair: number = 0; pair < pairs.length; ++pair) {
    const statement: number | null = pairs[pair]!.statement;
    if (statement !== null && bounded.has(statement)) {
      let list: number[] | undefined = byBounded.get(statement);
      if (list === undefined) {
        list = [];
        byBounded.set(statement, list);
      }
      list.push(pair);
    } else {
      kept.push(pair);
    }
  }
  for (const [number, { asked, tolerance }] of bounded) {
    const own: readonly number[] = byBounded.get(number) ?? [];
    if (own.length === 0) continue;
    boundSolids(readSolids(scene, solids, own, null, findings), gapOf, asked, slack, tolerance).forEach(
      add,
    );
  }

  const near: number = slack +
    bodies.reduce((
    most: number,
    { reach },
  ): number => Math.max(most, reach), 0);
  if (kept.length > 0) {
    const close = readSolids(scene, solids, kept, near, findings).filter(
      ({ pair, distance, exact }): boolean => exact || distance <= gapOf(pair) + near,
    );
    boundSolids(close, gapOf, null, slack, staging.staging.tolerance.distance).forEach(
      add,
    );
  }
  return found;
}

/** One row with the stated rank at which it counts. */
interface IRankedRow {
  readonly rank: number;
  readonly row: IPoseRow;
}
