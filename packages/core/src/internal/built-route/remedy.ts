import type { IAutoMovieBuiltRoute } from "@automovie/interface";

import { metres } from "./metres";

/**
 * How to clear one blocker, as a sentence fragment.
 */
export function remedy(
  blocker: IAutoMovieBuiltRoute.IBlocker,
  props: IAutoMovieBuiltRoute.IProps,
): string {
  const radius: number = props.radius;
  switch (blocker.type) {
    case "narrow-connector":
      return `widen connector "${blocker.connector}" to at least ${metres(2 * radius)} m (it is ${metres(blocker.width)} m)`;
    case "low-connector":
      return `raise connector "${blocker.connector}" to at least ${metres(props.height)} m clear (it is ${metres(blocker.clearHeight)} m), or plan for a shorter mover`;
    case "closed-connector":
      return `plan the route at second ${blocker.availableFrom} or later, when connector "${blocker.connector}" opens`;
    case "one-way-connector":
      return `let connector "${blocker.connector}" run out of the reached spaces, by its direction or its current operating state`;
    case "landing-off-floor":
      return `end connector "${blocker.connector}" on a walkable surface of space "${blocker.space}"`;
    case "cramped-landing":
      return `leave clear floor at least ${metres(radius)} m deep beside connector "${blocker.connector}" in space "${blocker.space}"`;
    case "unavailable-landing":
      return `plan the route at second ${blocker.availableFrom} or later, when surface "${blocker.surface}" beside connector "${blocker.connector}" becomes available`;
    case "low-landing":
      return `give space "${blocker.space}" at least ${metres(props.height)} m of headroom beside connector "${blocker.connector}", or plan for a shorter mover`;
    case "floor-split":
      return `open a way at least ${metres(2 * radius)} m wide across the floors of space "${blocker.space}", or move the obstacles that close it`;
    case "opening-without-connector":
      return `declare a passage connector through opening "${blocker.opening}" from space "${blocker.from}" to space "${blocker.to}"`;
  }
}
