import type { IAutoMovieConstructionLoft } from "@automovie/interface";

import { frameLoftAxis } from "../section-form/frameLoftAxis";
import { prepareFormIdentity } from "./prepareFormIdentity";

/**
 * Prepare the axis of each loft once for one request.
 *
 * Every seam end of a part and its drawing read the axis, and each boundary may state an equal
 * loft of its own. The axis and the stations read on it decide the answer, a refusal too.
 *
 * @param identify Keys of equal content within the request.
 */
export function prepareLoftAxes(
  identify: (form: object) => number = prepareFormIdentity(),
): (loft: IAutoMovieConstructionLoft) => ReturnType<typeof frameLoftAxis> {
  const axes: Map<number, ReturnType<typeof frameLoftAxis>> = new Map();
  return ({ axis, loops }) => {
    const stations: readonly number[] = loops.flatMap(({ sections }) =>
      sections.map(({ station }) => station),
    );
    const key: number = identify([axis, stations]);
    let prepared: ReturnType<typeof frameLoftAxis> | undefined = axes.get(key);
    if (prepared === undefined) {
      prepared = frameLoftAxis(axis, stations);
      axes.set(key, prepared);
    }
    return prepared;
  };
}
