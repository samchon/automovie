import {
  type IAutoMovieContourLoft64,
  type IAutoMoviePlanContourSlabs64Props,
} from "@automovie/interface";

import type { AdmitContourIntervals64Ring } from "./AdmitContourIntervals64Ring";
import type { AdmitContourIntervals64Slice } from "./AdmitContourIntervals64Slice";
import type { IAdmitContourIntervals64Group } from "./IAdmitContourIntervals64Group";

/** Admit explicit adjacent intervals, keeping independent usable groups. */
export function admitContourIntervals64(
  props: IAutoMoviePlanContourSlabs64Props,
): Map<number, IAutoMovieContourLoft64.IInterval> | undefined {
  if (props.intervals === undefined) return undefined;
  type Interval = IAutoMovieContourLoft64.IInterval;
  type Item = Interval["groups"][number];
  const result: Map<number, Interval> = new Map();
  const duplicated: Set<number> = new Set();
  function unprocessed(k: number, reason: string): Interval {
    return {
      beforeMm: props.slices[k - 1].y,
      afterMm: props.slices[k].y,
      groups: [
        {
          before: props.rings[k - 1].map(
            (_: AdmitContourIntervals64Ring, i: number): number => i,
          ),
          after: props.rings[k].map(
            (_: AdmitContourIntervals64Ring, i: number): number => i,
          ),
          supported: false,
          reason,
        },
      ],
    };
  }
  for (const interval of props.intervals) {
    const k: number = props.slices.findIndex(
      (section: AdmitContourIntervals64Slice): boolean => section.y === interval.afterMm,
    );
    if (k < 1 || props.slices[k - 1].y !== interval.beforeMm)
      throw new Error(
        "Explicit contour interval addresses must select an adjacent saved pair",
      );
    if (result.has(k)) {
      duplicated.add(k);
      result.set(
        k,
        unprocessed(k, "Explicit contour interval is declared more than once"),
      );
      continue;
    }
    const groups: IAdmitContourIntervals64Group[] = [];
    const reasons: Set<string>[] = [];
    const owners: [Map<number, Set<number>>, Map<number, Set<number>>] = [
      new Map(),
      new Map(),
    ];
    for (let ordinal: number = 0; ordinal < interval.groups.length; ordinal++) {
      const group: Item | undefined = interval.groups[ordinal];
      const why: Set<string> = new Set();
      reasons.push(why);
      const ids: [number[], number[]] = [[], []];
      const seen: [Set<number>, Set<number>] = [new Set(), new Set()];
      if (!group || (group.supported === false && !group.reason?.trim()))
        why.add(
          `Explicit contour group ${ordinal} needs a support declaration and reason`,
        );
      for (const side of [0, 1] as const) {
        const raw: readonly number[] | undefined =
          side === 0 ? group?.before : group?.after;
        if (raw === undefined) {
          why.add(
            `Explicit contour group ${ordinal} has no usable side ${side} incidence`,
          );
          continue;
        }
        for (let slot: number = 0; slot < raw.length; slot++) {
          const id: number = raw[slot];
          if (id < 0 || id >= props.rings[k - 1 + side].length) {
            why.add(
              `Explicit contour group ${ordinal} has an invalid local loop at side ${side} slot ${slot}`,
            );
            continue;
          }
          if (seen[side].has(id))
            why.add(
              `Explicit contour group ${ordinal} repeats local loop ${side}:${id}`,
            );
          else {
            seen[side].add(id);
            ids[side].push(id);
          }
          const uses: Set<number> = owners[side].get(id) ?? new Set();
          uses.add(ordinal);
          owners[side].set(id, uses);
        }
      }
      if (group?.supported && ids[0].length + ids[1].length === 0)
        why.add(`Explicit contour group ${ordinal} has no usable incidence`);
      groups.push({
        before: ids[0],
        after: ids[1],
        supported: group?.supported === true,
        reason: group?.reason ?? null,
      });
    }
    for (const side of [0, 1] as const)
      for (const [id, uses] of owners[side])
        if (uses.size > 1)
          for (const ordinal of uses)
            reasons[ordinal].add(
              `Explicit contour local loop ${side}:${id} belongs to conflicting groups`,
            );
    for (let ordinal: number = 0; ordinal < groups.length; ordinal++)
      if (reasons[ordinal].size) {
        groups[ordinal].supported = false;
        groups[ordinal].reason = [...reasons[ordinal]].join("; ");
      }
    const missing: [number[], number[]] = [[], []];
    for (const side of [0, 1] as const)
      for (let id: number = 0; id < props.rings[k - 1 + side].length; id++)
        if (!owners[side].has(id)) missing[side].push(id);
    if (missing[0].length || missing[1].length)
      groups.push({
        before: missing[0],
        after: missing[1],
        supported: false,
        reason:
          "Explicit contour incidence omits saved loops; no continuation is inferred",
      });
    result.set(k, {
      beforeMm: interval.beforeMm,
      afterMm: interval.afterMm,
      groups,
    });
  }
  for (let k: number = 1; k < props.slices.length; k++)
    if (!result.has(k))
      result.set(
        k,
        unprocessed(
          k,
          "Explicit contour interval is missing; no continuation is inferred",
        ),
      );
  for (const k of duplicated)
    result.set(
      k,
      unprocessed(k, "Explicit contour interval is declared more than once"),
    );
  for (const event of props.declaredEvents) {
    const k: number = props.slices.findIndex(
      (section: AdmitContourIntervals64Slice): boolean => section.y === event.afterMm,
    );
    if (k < 1 || props.slices[k - 1].y !== event.beforeMm)
      throw new Error(
        "Explicit contour events require adjacent saved brackets",
      );
  }
  return result;
}
