import type {
  IAutoMovieBuiltElement,
  IAutoMovieTravelMotion,
} from "@automovie/interface";

import { travelDelta } from "./travelDelta";

/**
 * Place every member at the travel a state gives it, whatever the member is. A member
 * without a value there, or without its element, stays at rest.
 *
 * @param values The travel of each member by its id.
 * @param deltas Displacement of each element, in the order of `elements`, written here.
 */
export function applyTravel(
  elements: readonly IAutoMovieBuiltElement[],
  members: readonly {
    readonly id: string;
    readonly element: string;
    readonly motion: IAutoMovieTravelMotion;
  }[],
  values: ReadonlyMap<string, number>,
  deltas: (number[] | undefined)[],
): void {
  for (const { id, element, motion } of members) {
    const value: number | undefined = values.get(id);
    if (value === undefined) continue;
    const place: number = elements.findIndex((one) => one.id === element);
    if (place >= 0) deltas[place] = travelDelta(motion, value);
  }
}
