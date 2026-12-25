import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ISolidGap } from "../statement-measuring/ISolidGap";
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
 * bodies, all of its pairs are read in order so every public answer and diagnostic is preserved.
 * Any other pair that is farther from its gap than one step can bring it gives no row in this round.
 */
export function pairRows(
  { props, ground, statements, bodies, freedoms }: IPoseProblem,
  scene: IMeasuringScene,
  findings: StagedFinding[],
  read: typeof readSolids = readSolids,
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

  // Batch all exact bounded statement buckets into one deduplicated clearance read per pose,
  // preserving every pair in order so all public answers and diagnostics remain exact.
  const boundedEntries: {
    readonly own: readonly number[];
    readonly asked: IAskedRange;
    readonly tolerance: number;
  }[] = [];
  const allBounded: number[] = [];
  for (const [number, { asked, tolerance }] of bounded) {
    const own: readonly number[] = byBounded.get(number) ?? [];
    if (own.length === 0) continue;
    for (let i: number = 0; i < own.length; ++i) allBounded.push(own[i]!);
    boundedEntries.push({ own, asked, tolerance });
  }
  if (allBounded.length > 0) {
    const gaps: readonly ISolidGap[] = read(
      scene,
      solids,
      allBounded,
      null,
      findings,
    );
    let cursor: number = 0;
    for (let e: number = 0; e < boundedEntries.length; ++e) {
      const { own, asked, tolerance } = boundedEntries[e]!;
      const stmtGaps: ISolidGap[] = [];
      let ownIdx: number = 0;
      while (cursor < gaps.length && ownIdx < own.length) {
        const gap: ISolidGap = gaps[cursor]!;
        while (ownIdx < own.length && own[ownIdx] !== gap.pair) ++ownIdx;
        if (ownIdx < own.length && own[ownIdx] === gap.pair) {
          stmtGaps.push(gap);
          ++cursor;
          ++ownIdx;
        }
      }
      boundSolids(stmtGaps, gapOf, asked, slack, tolerance).forEach(add);
    }
  }

  const near: number = slack +
    bodies.reduce((
    most: number,
    { reach },
  ): number => Math.max(most, reach), 0);
  if (kept.length > 0) {
    const close = read(scene, solids, kept, near, findings).filter(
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
