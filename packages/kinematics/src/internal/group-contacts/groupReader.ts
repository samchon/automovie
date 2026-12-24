import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IGroupTouch } from "./IGroupTouch";
import type { IPreparedGroupContacts } from "./IPreparedGroupContacts";
import { readGroupSite } from "./readGroupSite";

export function groupReader(
  touches: readonly IGroupTouch[],
): IPreparedGroupContacts["read"] {
  return ({ filmSecond, side }, rows) => {
    const result: Reader.IGroupContact[] = [];
    for (const touch of touches) {
      const { start, end, group, contact } = touch;
      if (
        side === "left" ? filmSecond <= start || filmSecond > end : filmSecond < start || filmSecond >= end
      )
        continue;
      const a: Reader.IMaterialPoint = readGroupSite(
        touch.a,
        rows[touch.a.index]!.subject,
      );
      const b: Reader.IMaterialPoint = readGroupSite(
        touch.b,
        rows[touch.b.index]!.subject,
      );
      result.push({ group, contact, a, b, gap: V.distance(a.point, b.point) });
    }
    return result;
  };
}
