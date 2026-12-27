import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";
import { partStaging } from "../movement-plan/partStaging";
import { groupPieces } from "../piece-joining/groupPieces";
import { isSameList } from "../piece-joining/isSameList";
import type { IFindings } from "./IFindings";

/**
 * Reuse a whole group's answers only for the immediately preceding look on the same clock.
 * The rows stay in declaration order even when two groups interleave. Within a changed group
 * the ordinary per-curve comparison still runs. Only the inputs themselves survive a call,
 * never a chain through the preceding look or its solver.
 */
export function prepareParts(
  props: Pick<Props, "staging" | "reads" | "schedule">,
) {
  const { schedule, reads } = props;
  let groups: ReturnType<typeof partStaging> | undefined;
  let prior: {
    readonly inputs: Inputs;
    readonly pieces: ReturnType<typeof groupPieces>;
    readonly rows: Rows;
    readonly answers: readonly IFindings[];
  } | undefined;
  return (
    next: Props,
    rig: (body: number) => readonly IFindings[],
    statement: (number: number) => readonly IFindings[],
  ): readonly IFindings[] => {
    const { staging, interval, masses, wanted, loose, tracks, blows, opened } = next;
    const inputs = {
      staging,
      interval,
      masses,
      wanted,
      loose,
      tracks,
      blows,
      opened,
    };
    const pieces = groupPieces(next.pieces);
    const old = prior !== undefined && next.schedule === schedule && next.reads === reads &&
      next.last?.checked.answers.requirements === prior.answers && staging === prior.inputs.staging &&
      Object.is(interval.start, prior.inputs.interval.start) && Object.is(interval.end, prior.inputs.interval.end) &&
      isSameList(wanted, prior.inputs.wanted) && isSameList(tracks ?? [], prior.inputs.tracks ?? []) &&
      isSameList(masses, prior.inputs.masses) && isSameList(loose ?? [], prior.inputs.loose ?? []) &&
      isSameList(blows ?? [], prior.inputs.blows ?? []) && sameContent(opened, prior.inputs.opened)
      ? prior : undefined;
    const count = staging.bodies.length;
    const rows: (readonly IFindings[])[] = new Array(
      count + staging.statements.length,
    );
    if (old !== undefined) {
      // Only a compatible earlier answer can supply a group. A fresh
      // preparation may instead reuse individual curve checks alone.
      groups ??= partStaging(props);
      for (const group of groups) {
        if (
          !group.bodies.every((body) => isSameList(pieces.get(body) ?? [], old.pieces.get(body) ?? []))
        )
          continue;
        for (const body of group.bodies) rows[body] = old.rows[body]!;
        for (const n of group.statements)
          rows[count +
          n] =
          old.rows[count +
          n]!;
      }
    }
    for (const body of staging.bodies.keys()) rows[body] ??= rig(body);
    for (const n of staging.statements.keys()) rows[count + n] ??= statement(n);
    const answers = rows.flat();
    prior = { inputs, pieces, rows, answers };
    return answers;
  };
}
type Props = AutoMovieKinematicsBaseChecking.IProps;
type Rows = readonly (readonly IFindings[])[];

type Inputs = Pick<Props, "staging" | "interval" | "masses" | "wanted" | "loose" | "tracks" | "blows" | "opened">;
