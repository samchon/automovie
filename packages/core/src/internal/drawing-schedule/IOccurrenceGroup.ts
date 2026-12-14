import type { IOccurrence } from "./IOccurrence";

/*
 * One level of the schedule's row index: each key field narrows the group,
 * and the node a whole key reaches holds that row's occurrences.
 */
export interface IOccurrenceGroup {
  children: Map<string | number | null, IOccurrenceGroup>;
  bucket: IOccurrence[] | undefined;
}
