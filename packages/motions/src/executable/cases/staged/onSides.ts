import type { AutoMovieBodySide } from "@automovie/interface";

import type { handCase } from "./handCase";
import { FINGERS } from "../../../internal/whole-body/FINGERS";

/** The same hand on each of these sides, mirrored. Both when no side is named. */
export function onSides(hand: handCase.IHand, sides: readonly AutoMovieBodySide[] = ["left", "right"]): handCase.IStroke["hands"] {
  return Object.fromEntries(sides.map((side) => [side, hand]));
}
export namespace onSides {
  /** Further acts lead both hands. */
  export const FREE = { left: {}, right: {} } as const satisfies handCase.IStroke["hands"];

  /** Both hands closed round what they hold. */
  export const GRIPPED: handCase.IStroke["hands"] = onSides({ fingers: FINGERS.gripped });

  /** Both hands as they hang. */
  export const EASED: handCase.IStroke["hands"] = onSides({ fingers: FINGERS.eased });
}
