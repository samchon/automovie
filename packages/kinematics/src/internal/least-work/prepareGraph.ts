import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IMovementPlan } from "../movement-plan/IMovementPlan";
import { numberOwners } from "../movement-plan/numberOwners";
import type { IPreparedCheck } from "./IPreparedCheck";
import { growOpenSet } from "./growOpenSet";
import { placedUnknowns } from "./placedUnknowns";
import { statementInterval } from "./statementInterval";

/**
 * Number the unknowns of a staging and tell what connects and what decides them at its seconds, whatever moves.
 *
 * @param holdersOf Who holds each body, from whoever has read it already.
 */
export function prepareGraph(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
  holdersOf: IPreparedCheck["holders"] = () => AutoMovieKinematicsHolderReading.read(
    props,
  ),
): IPreparedCheck.IGraph {
  const { roots } = props.reads;
  const placed: IPreparedCheck.IGraph["placed"] = placedUnknowns(
    props,
    roots,
    holdersOf(),
  );
  const holders: Map<number, IMovementPlan.IHolder[]> = new Map();
  for (const { unknown, interval, holder } of placed.value ?? []) {
    if (holder === undefined) continue;
    const own: IMovementPlan.IHolder[] | undefined = holders.get(unknown);
    if (own === undefined)
      holders.set(unknown, [{ relation: holder, interval }]);
    else own.push({ relation: holder, interval });
  }
  const owners = numberOwners(roots);
  const spans: Map<number, readonly IAutoMovieMotionInterval[]> = new Map();
  const fades: Map<number, IMovementPlan.IFade[]> = new Map();
  for (const one of props.staging.statements) {
    if (one.statement.type !== "base") continue;
    const fade = one.statement.correction?.fade;
    if (fade === undefined) continue;
    const interval = statementInterval(one, props.schedule);
    if (interval === null) continue;
    const body = one.bodies[0]!;
    const own = fades.get(body);
    if (own === undefined) fades.set(body, [{ ...fade, interval }]);
    else own.push({ ...fade, interval });
  }
  return {
    roots,
    owners,
    index: growOpenSet.prepare(props),
    placed,
    holders,
    fades,
    carried,
  };

  function carried(
    unknown: number,
    violated: IAutoMovieMotionInterval,
  ): boolean {
    const list = holders.get(unknown);
    if (list === undefined) return false;
    let coverage = spans.get(unknown);
    if (coverage === undefined) spans.set(unknown, coverage = mergeHolds(list));
    const { from, to } = props.staging.bodies[owners[unknown]!]!;
    const { seconds } = props.schedule;
    return coverage.some(({ start, end }) =>
      (start < violated.start || (start === violated.start && start === seconds[from])) &&
      (violated.end < end || (violated.end === end && end === seconds[to])));
  }
}

/** Two successive holders leave no free side between them. A single instant covers neither side. */
function mergeHolds(
  list: readonly IMovementPlan.IHolder[],
): readonly IAutoMovieMotionInterval[] {
  const merged: { start: number; end: number }[] = [];
  const sorted = list.map(({ interval }) => interval).filter(({ start, end }) => start < end)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  for (const { start, end } of sorted) {
    const last = merged.at(-1);
    if (last === undefined || start > last.end) merged.push({ start, end });
    else last.end = Math.max(last.end, end);
  }
  return merged;
}
