import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
  IAutoMovieRigRelation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationPiece } from "./IRelationPiece";
import type { IRelationTask } from "./IRelationTask";
import { groupPairs } from "./groupPairs";
import { proveGroup } from "./proveGroup";
import { readRigRelations } from "./readRigRelations";

/**
 * Evaluate every `rig.relations` entry (`apart`, `inside`, `covered`) over the rig's
 * admitted coordinate ranges (or at its rest/pinned pose when no coordinate moves the relation).
 */
export function askRigRelations(
  rig: IAutoMovieResolvedRig,
  most: number = 1024,
  options?: {
    readonly relations?: readonly IAutoMovieRigRelation[];
    readonly pose?: Float64Array;
  },
): IAutoMovieStagingResult<
  readonly {
    readonly id: string;
    readonly passed: boolean;
    readonly miss: number;
    readonly pair: readonly [string, string] | null;
    readonly missing: string | null;
  }[],
  readonly {
    readonly id: string;
    readonly passed: boolean;
    readonly miss: number;
    readonly pair: readonly [string, string] | null;
    readonly missing: string | null;
  }[]
> {
  const errors: StagedFinding[] = [];
  const relations = options?.relations ?? rig.rig.relations;
  if (!relations?.length) return { success: true, value: [] };
  const asks = readRigRelations(rig, relations, errors);
  if (asks.every((ask) => !ask.pairs.length)) {
    const value = asks.map(({ id, missing }) => ({ id, passed: missing === null, miss: 0, pair: null, missing }));
    return errors.length ? { success: false, value, errors } : { success: true, value };
  }
  const numbers: Map<IRelationPiece, number> = new Map();
  const pieceLinks: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  let nextLink: number = rig.links.length;
  for (const ask of asks) {
    for (const pair of ask.pairs) {
      if (pair.type === "measured") continue;
      for (const side of [pair.a, pair.b] as const) {
        if (numbers.has(side)) continue;
        numbers.set(side, nextLink++);
        pieceLinks.push({
          parent: side.link,
          solids: side.solids,
          line: null,
        });
      }
    }
  }
  const prep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...rig.links.map((link): AutoMoviePhysicsClearancePreparing.ILink => ({
        parent: link.parent,
        solids: [],
        line: null,
      })),
      ...pieceLinks,
    ],
  });
  if (!prep.success) errors.push(...prep.errors);
  const bodies: AutoMoviePhysicsClearancePreparing.IPrepared = prep.value;
  const pose: Float64Array | undefined = options?.pose;
  const ranges: readonly IAutoMovieRigRange[] = rig.coordinates.map(
    ({ least, most: upper }, index) => {
      if (pose !== undefined && index < pose.length) {
        const value: number = pose[index]!;
        return { least: value, most: value };
      }
      return { least, most: upper };
    },
  );

  const results: {
    readonly id: string;
    readonly passed: boolean;
    readonly miss: number;
    readonly pair: readonly [string, string] | null;
    readonly missing: string | null;
  }[] = [];

  for (const ask of asks) {
    if (ask.missing !== null) {
      results.push({
        id: ask.id,
        passed: false,
        miss: 0,
        pair: null,
        missing: ask.missing,
      });
      continue;
    }
    if (ask.pairs.length === 0) {
      results.push({
        id: ask.id,
        passed: true,
        miss: 0,
        pair: null,
        missing: null,
      });
      continue;
    }
    const task: IRelationTask = { rig, ask, ranges, bodies, numbers };
    const groups = groupPairs(task, errors);
    let passed: boolean = true;
    let worstMiss: number = 0;
    let worstPair: readonly [string, string] | null = null;
    let missingReason: string | null = null;

    for (const group of groups) {
      if ("missing" in group.box) {
        passed = false;
        missingReason ??= group.box.missing;
        continue;
      }
      const { findings } = proveGroup(
        task,
        group,
        group.box,
        ask.tolerance,
        most,
        errors,
      );
      for (const finding of findings) {
        if (finding.answer === null) {
          passed = false;
          missingReason ??= finding.doubt ?? "Unproven relation.";
          continue;
        }
        if (finding.answer.type === "undecided" || finding.answer.type === "untested") {
          passed = false;
          missingReason ??= finding.answer.reason;
          continue;
        }
        if (finding.answer.type === "below") {
          passed = false;
          const dist: number = finding.answer.least;
          const pairMiss: number =
            finding.pair.type === "measured"
              ? Math.max(0, -dist)
              : Math.max(0, finding.pair.gap - dist);
          if (pairMiss > worstMiss || worstPair === null) {
            worstMiss = pairMiss;
            worstPair = [finding.pair.a.name, finding.pair.b.name];
          }
        }
      }
    }

    results.push({
      id: ask.id,
      passed,
      miss: worstMiss,
      pair: worstPair,
      missing: missingReason,
    });
  }

  if (errors.length === 0) {
    return { success: true, value: results };
  }
  return { success: false, value: results, errors };
}
