import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { turnedWall } from "./turnedWall";

/**
 * The named tubes of a model as walls with a rounded lip, each between its own two ends.
 *
 * @param shape How each wall leaves its straight flare and how far its lip rolls out.
 */
export function lippedWall<Id extends string, D extends string>(
  { parts }: Pick<IAutoMovieModelDeclaration<Id, D>, "parts">,
  names: RegExp,
  shape: Pick<Parameters<typeof turnedWall<D>>[0], "rows" | "bead"> = {},
): AutoMovieArchetypeDetail.ISelection<D>["drawings"] {
  return parts.flatMap(({ id, shape: cell }) => {
    if (cell.type !== "tube" || !names.test(id)) return [];
    const foot = cell.stations[0]!;
    const rim = cell.stations.at(-1)!;
    return [{
      part: id,
      form: turnedWall<D>({
        foot: foot.outer, rim: rim.outer, wall: difference(rim.outer, rim.inner!), height: rim.y, ...shape,
      }),
    }];
  });
}
