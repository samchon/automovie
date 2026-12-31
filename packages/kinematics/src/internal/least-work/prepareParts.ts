import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { partStaging } from "../movement-plan/partStaging";
import { groupPieces } from "../piece-joining/groupPieces";
import { isSameList } from "../piece-joining/isSameList";
import { sameInput } from "../span-recalling/sameInput";
import type { IFindings } from "./IFindings";
import { looseCuts } from "./looseCuts";
import type { prepareWantedPlaces } from "./prepareWantedPlaces";
import { readsMass } from "./readsMass";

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
  // The caller supplies the staging of the last successful check. Its
  // surface readers can own a request, so keep only the rows here.
  let prior: ILook | undefined;
  return (
    next: Props & {
      readonly wantedOf: ReturnType<typeof prepareWantedPlaces>;
      readonly publish: (save: () => void) => void;
    },
    rig: (body: number) => readonly IFindings[],
    statement: (number: number) => readonly IFindings[],
  ): readonly IFindings[] => {
    const { staging, interval, masses, wanted, loose, tracks, blows, opened } = next;
    const inputs: Inputs = {
      interval,
      masses,
      wanted,
      loose,
      tracks,
      blows,
      opened,
    };
    const compatible: boolean = next.schedule === schedule && next.reads === reads;
    const last = compatible && next.last?.staging === staging &&
      next.last.checked.answers.requirements === prior?.answers ? prior : undefined;
    const old: ILook | undefined = last !== undefined &&
      Object.is(interval.start, last.inputs.interval.start) && Object.is(interval.end, last.inputs.interval.end) &&
      isSameList(tracks ?? [], last.inputs.tracks ?? []) &&
      isSameList(masses, last.inputs.masses) && isSameList(loose ?? [], last.inputs.loose ?? []) &&
      isSameList(blows ?? [], last.inputs.blows ?? []) && sameInput(opened, last.inputs.opened)
      ? last : undefined;
    const count: number = staging.bodies.length;
    const rows: (readonly IFindings[])[] = new Array(
      count + staging.statements.length,
    );
    let groups = last?.groups;
    let nextGrouped: ReturnType<typeof groupPieces> | undefined;
    const identical: boolean = old !== undefined && (next.pieces === old.ordered || isSameList(next.pieces, old.ordered));
    const hasLooseCut: boolean = old !== undefined && !identical &&
      looseCuts(old.ordered, next.pieces).length > 0;
    if (old !== undefined && (identical ||
      wanted === old.inputs.wanted || isSameList(wanted, old.inputs.wanted))) {
      // Only a compatible earlier answer can supply a group. A fresh
      // preparation may instead reuse individual curve checks alone.
      groups ??= partStaging(next, undefined, next.schedule.seconds);
      const pieces = identical ? undefined : (nextGrouped = groupPieces(next.pieces));
      const previous = identical ? undefined : (old.grouped ??= groupPieces(old.ordered));
      // Only active statements asked for a slot. Recheck every one they
      // asked for, including misses, before skipping their callbacks.
      const unchanged = (number: number): boolean => {
        const slots = old.origins.get(number);
        if (slots === undefined) return true;
        for (const [slot, before] of slots) {
          const now = next.wantedOf.origin(number, slot);
          if (now === before) continue;
          if (now === null || before === null ||
              now.place !== before.place || now.attitude !== before.attitude)
            return false;
        }
        return true;
      };
      for (const group of groups) {
        // Non-mass statements cut only on pieces of bodies in their own group (collectRelevantPieces).
        if (
          (hasLooseCut && group.statements.some((n) => staging.statements[n]!.frames.some(readsMass))) ||
          (pieces && previous && !group.bodies.every((body) =>
            isSameList(pieces.get(body) ?? [], previous.get(body) ?? []))) ||
          !group.statements.every(unchanged)
        )
          continue;
        for (const body of group.bodies) rows[body] = old.rows[body]!;
        for (const n of group.statements)
          rows[count + n] = old.rows[count + n]!;
      }
    }
    for (const body of staging.bodies.keys()) rows[body] ??= rig(body);
    for (const n of staging.statements.keys()) rows[count + n] ??= statement(n);
    const answers: readonly IFindings[] = rows.flat();
    const saved: ILook = {
      inputs,
      groups,
      rows,
      answers,
      ordered: next.pieces,
      grouped: identical ? old?.grouped : nextGrouped,
      origins: next.wantedOf.selected,
    };
    next.publish(() => { prior = compatible ? saved : undefined; });
    return answers;
  };
}
type Props = AutoMovieKinematicsBaseChecking.IProps;
type Inputs = Pick<Props, "interval" | "masses" | "wanted" | "loose" | "tracks" | "blows" | "opened">;

interface ILook {
  readonly inputs: Inputs;
  readonly groups: ReturnType<typeof partStaging> | undefined;
  readonly ordered: Props["pieces"];
  grouped: ReturnType<typeof groupPieces> | undefined;
  readonly origins: ReturnType<typeof prepareWantedPlaces>["selected"];
  readonly rows: readonly (readonly IFindings[])[];
  readonly answers: readonly IFindings[];
}
