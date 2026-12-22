import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "./IHumanAction";

/** Whether a part of an action works with the arm or the hand of a side. */
export function worksArm(
  parts: readonly IHumanAction.Part[],
  side: AutoMovieHumanSide,
): boolean {
  return parts.some((part) => {
    if (!("props" in part)) return "side" in part && part.side === side;
    const props: object = part.props;
    return ("side" in props && props.side === side) ||
      ("sides" in props && Array.isArray(props.sides) && props.sides.includes(side)) ||
      ("effector" in props && typeof props.effector === "object" && props.effector !== null &&
        "side" in props.effector && props.effector.side === side);
  });
}
