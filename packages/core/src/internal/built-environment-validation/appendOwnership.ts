import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import type { IParentedRecord } from "./IParentedRecord";

/*
 * Report every record whose topmost ancestor is no unit's root.
 */
export function appendOwnership(
  records: readonly IParentedRecord[],
  parents: ReadonlyMap<string, string | null>,
  roots: ReadonlySet<string>,
  path: string,
  label: string,
  rootLabel: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  records.forEach(
    (record: { id: string; parent: string | null }, index: number): void => {
      const seen: Set<string> = new Set([record.id]);
      let current: string = record.id;
      let parent: string | null = record.parent;
      while (parent !== null) {
        // A dangling or cyclic parent is already reported on its own path, and
        // walking it further would only repeat that one defect as an ownership
        // gap the author cannot act on.
        if (!parents.has(parent) || seen.has(parent)) return;
        seen.add(parent);
        current = parent;
        parent = parents.get(parent)!;
      }
      if (!roots.has(current))
        collector.push(
          "type",
          `${path}[${index}].parent`,
          `${label} "${record.id}" belongs to no building unit; its topmost ${label} "${current}" must be declared as some building unit's ${rootLabel}`,
          record.parent,
        );
    },
  );
}
