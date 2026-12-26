import type { AutoMovieBodySide } from "@automovie/interface";

import { barShape } from "./barShape";
import type { handCase } from "./handCase";
import { FINGERS } from "../../../internal/whole-body/FINGERS";

/** The same hand on each of these sides, mirrored. Both when no side is named. */
export function onSides(hand: handCase.IHand, sides: readonly AutoMovieBodySide[] = ["left", "right"]): handCase.IStroke["hands"] {
  return Object.fromEntries(sides.map((side) => [side, hand]));
}
export namespace onSides {
  /** Further acts lead both hands. */
  export const FREE = { left: {}, right: {} } as const satisfies handCase.IStroke["hands"];

  /** Both hands closed round a bar that is so many metres thick from its middle line to its surface. */
  export function round(radius: number): handCase.IStroke["hands"] {
    return onSides({ fingers: FINGERS[barShape(radius)] });
  }

  /** Both hands as they hang. */
  export const EASED: handCase.IStroke["hands"] = onSides({ fingers: FINGERS.eased });
}
