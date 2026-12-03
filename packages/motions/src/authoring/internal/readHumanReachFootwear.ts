import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { measureWardrobeFoot } from "../../dressing/internal/measureWardrobeFoot";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import type { HumanThreadInput } from "./HumanThreadInput";

/** Admit the opening and handle names and bind the working limbs. */
function footwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): Parameters<typeof measureWardrobeFoot> {
  const side: AutoMovieHumanSide = props.limb === "leftLeg" ? "left" : "right";
  const hand: AutoMovieHumanSide =
    props.held?.hand ?? (side === "left" ? "right" : "left");
  const off: boolean = props.direction === "off";
  if (
    props.opening !== "opening" ||
    (props.held !== undefined && (off || props.held.site !== "hold"))
  )
    throw wardrobeHands.refusal(
      "opening",
      props.held?.site ?? props.opening,
      off
        ? "use the opening and let removal select its heel-counter grip"
        : "use the staged footwear's opening and hold sites",
    );
  return [{ ...context, params: { prop: props.garment } }, side, hand, off];
}

export { footwear as readHumanReachFootwear };
