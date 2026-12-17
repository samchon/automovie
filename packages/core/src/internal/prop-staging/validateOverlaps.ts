import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { AutoMovieCoreProp } from "../../film/composition/AutoMovieCoreProp";
import type { IStagedProp } from "./IStagedProp";
import { pairKey } from "./pairKey";

/**
 * Refuse two placed props sharing interior volume without a declared contact.
 */
export function validateOverlaps(
  staged: readonly IStagedProp[],
  out: IAutoMovieViolationAppendSink,
): void {
  const contacts: string[] = [];
  for (const entry of staged)
    for (const relation of entry.prop.placement?.relations ?? [])
      if (relation.target.kind === "prop-affordance")
        contacts.push(pairKey(entry.prop.node, relation.target.prop));
  for (let left: number = 0; left < staged.length; ++left)
    for (let right: number = left + 1; right < staged.length; ++right) {
      const a: IStagedProp = staged[left]!;
      const b: IStagedProp = staged[right]!;
      if (a.prop.placement === undefined || b.prop.placement === undefined)
        continue;
      if (contacts.includes(pairKey(a.prop.node, b.prop.node))) continue;
      if (!AutoMovieCoreProp.propBoundsOverlap(a.occupancy, b.occupancy))
        continue;
      out.push(
        "range",
        `$input.props[${b.index}].placement.footprint`,
        `staged occupancy overlaps prop "${a.prop.node}", which declares no contact with it`,
        a.prop.node,
      );
    }
}
