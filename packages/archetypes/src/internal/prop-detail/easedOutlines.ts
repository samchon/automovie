import type { IAutoMovieModelDeclaration, IAutoMovieModelOutlinePoint } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { outlineForm } from "../detail-forms/outlineForm";

/**
 * The named plates of a model by the outline and the holes that each is cut to, with their
 * edges worked from the back to the front. An outline that another part gives stays as it is.
 *
 * @param edge Shares of the depth, each with the share of the outline that stands there.
 */
export function easedOutlines<D extends string>(
  parts: IAutoMovieModelDeclaration<string, D>["parts"],
  names: RegExp,
  edge: Parameters<typeof outlineForm>[2],
): AutoMovieArchetypeDetail.ISelection<D>["drawings"] {
  return parts.flatMap(({ id, shape }) => {
    if (shape.type !== "extrusion" || shape.depth === undefined || !names.test(id)) return [];
    const { outer, holes = [], depth } = shape;
    return stands<D>(outer) && holes.every((hole) => stands<D>(hole))
      ? [{ part: id, form: outlineForm<D>(outer, depth, edge, holes) }]
      : [];
  });
}

type Corner<D extends string> = IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D>;

/** Whether an outline names no other part. */
function stands<D extends string>(
  ring: readonly Corner<D>[],
): ring is Parameters<typeof outlineForm<D>>[0] {
  return ring.every((corner) => !("part" in corner));
}
