import type {
  IAutoMovieInstanceSetPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { localInstancePoint } from "./localInstancePoint";
import { prepareRoutePoint } from "./prepareRoutePoint";

/**
 * Prepare one member's point before the set heading is applied.
 *
 * Local layouts answer in the set frame. A route answers in the world ground
 * plan, because the route snapshot is already there, so its heading and anchor
 * translation are skipped by the caller.
 */
export function prepareLocalInstancePoint(
  instanceSet: IAutoMovieInstanceSetPlacement,
): (slot: number) => IAutoMovieVector3 {
  const { layout } = instanceSet;
  return layout.kind === "along-route"
    ? prepareRoutePoint(instanceSet, layout)
    : (slot) => localInstancePoint(instanceSet, layout, slot);
}
