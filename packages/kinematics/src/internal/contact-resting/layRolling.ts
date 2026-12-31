import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { locateFindings } from "../finding-placing/locateFindings";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { foldAll } from "../leg-solving/foldAll";
import type { IPieceChange } from "../piece-joining/IPieceChange";
import { findPieceChanges } from "../piece-joining/findPieceChanges";
import { groupPieces } from "../piece-joining/groupPieces";
import { isMovedOtherwise } from "../piece-joining/isMovedOtherwise";
import { isSameList } from "../piece-joining/isSameList";
import type { IRollingPlan } from "./IRollingPlan";
import { leadsOfRolling } from "./leadsOfRolling";

/**
 * Lay what follows from rolling over a finished movement.
 *
 * It is a closed form of all that lies below it, made anew each time and never added to an older
 * one. So it has to be the last thing that is laid. Whatever reads or corrects the movement
 * then finds the wheels turned.
 *
 * A body rolls anew where it, what it rolls on or what bears one of them moves
 * otherwise than before. Its turn adds up over the whole way, so then all of it
 * is laid again.
 *
 * @param pieces The movement of all bodies without any rolling, with a place for each root.
 * @param before What was laid last with the same staging and times. Absent, nothing.
 */
export function layRolling(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  plan: IRollingPlan = leadsOfRolling(timed),
  before?: IMadeMovement.IRolled,
): IAutoMovieStagingResult<IMadeMovement.IRolled> {
  const { staging } = timed;
  const layers: IMadeMovement.ILayer[] = [];
  const changes: Map<number, IPieceChange[]> =
    before === undefined ? new Map() : findPieceChanges(before.given, pieces);
  let all: readonly IAutoMovieResolvedPieces[] = pieces;
  // Rolling adds turns alone, so bodies, holders and intervals stay those of `pieces`.
  const groups = groupPieces(before === undefined ? [] : pieces);
  for (const [index, layer] of plan.layers.entries()) {
    const last: IMadeMovement.ILayer | undefined = before?.layers[index];
    const old: IMadeMovement.ILayer | undefined =
      last?.layer.body === layer.body ? last : undefined;
    const below: readonly IAutoMovieResolvedPieces[] = all.filter(
      ({ body }) => body === layer.body,
    );
    const isKept: boolean =
      old !== undefined &&
      isSameLayer(old.layer, layer) &&
      [
        layer.body,
        ...layer.leads.flatMap(({ statement }) =>
          staging.statements[statement]!.frames.flatMap(bodiesOfFrame),
        ),
      ].every(
        (body) =>
          !isMovedOtherwise(staging, changes, groups, {
            body,
            interval: { start: -Infinity, end: Infinity },
            root: false,
          }),
      );
    const { corrections, findings }: IRolling = isKept
      ? old!
      : roll(timed, all, layer);
    const own: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =
      isKept && isSameList(old!.below, below)
        ? { success: true, value: old!.pieces }
        : foldAll(timed, below, corrections);
    if (!own.success) return own;
    layers.push({ layer, below, corrections, pieces: own.value, findings });
    if (before !== undefined)
      changes.set(layer.body, [
        ...(changes.get(layer.body) ?? []),
        ...(old === undefined
          ? [{ interval: { start: -Infinity, end: Infinity }, root: true }]
          : (findPieceChanges(old.pieces, own.value).get(layer.body) ?? [])),
      ]);
    if (corrections.length === 0) continue;
    let next: number = 0;
    all =
      all.map((one) => (one.body === layer.body ? own.value[next++]! : one));
  }
  return {
    success: true,
    value: {
      given: pieces,
      layers,
      pieces: all,
      findings: layers.flatMap(({ findings }) => findings),
    },
  };
}

/** What rolling adds to one body, and what is wrong with it. */
type IRolling = Pick<IMadeMovement.ILayer, "corrections" | "findings">;

function roll(
  { passes, staging }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  layer: IRollingPlan.ILayer,
): IRolling {
  const rolled = locateFindings(
    staging,
    staging.statements,
    AutoMovieKinematicsSurfaceRolling.roll({
      staging: passes.prepareSurfaces(staging),
      pieces,
      ...layer,
    }),
  );
  const findings: IPasses.IFinding[] = rolled.success ? [] : [...rolled.errors];
  findings.push(...(rolled.warnings ?? []));
  return { corrections: rolled.value.corrections, findings };
}

/** Whether the same follows from the same relations up to the same seconds. */
function isSameLayer(a: IRollingPlan.ILayer, b: IRollingPlan.ILayer): boolean {
  return (
    a.leads === b.leads &&
    a.taken.length === b.taken.length &&
    a.taken.every(({ coordinate, second, goesOn }, index) => {
      const other: IRollingPlan.ILayer["taken"][number] = b.taken[index]!;
      return (
        coordinate === other.coordinate &&
        second === other.second &&
        goesOn === other.goesOn
      );
    })
  );
}
