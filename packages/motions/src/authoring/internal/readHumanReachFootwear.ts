import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { measureWardrobeFoot } from "../../internal/footwear/measureWardrobeFoot";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import type { HumanThreadInput } from "../../internal/apparel/overhead/HumanThreadInput";

/** Admit the opening and handle names and bind the working limbs. */
function footwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): Parameters<typeof measureWardrobeFoot> {
  const side: AutoMovieHumanSide = props.limb === "leftLeg" ? "left" : "right";
  const hand: AutoMovieHumanSide =
    props.held?.hand ?? (side === "left" ? "right" : "left");
  const off: boolean = props.direction === "off";
  if (props.opening !== "opening" || (off && props.held !== undefined))
    throw createWardrobeRefusal(
      "opening",
      props.held?.site ?? props.opening,
      off
        ? "use the opening and let removal select its heel-counter grip"
        : "use the staged footwear's opening site",
    );
  const site: string | undefined = props.held?.site;
  const selected =
    context.entry.holds[hand] === props.garment
      ? context.entry.holdSites?.[hand]
      : undefined;
  if (site !== undefined && selected !== undefined && site !== selected.site)
    throw createWardrobeRefusal(
      "site",
      site,
      selected.site === undefined
        ? `the ${hand} hand has no recorded grip site for the staged footwear`
        : `the ${hand} hand holds the staged footwear at ${selected.site}`,
    );
  return [
    {
      ...context,
      params: { prop: props.garment },
      ...(site === undefined || selected !== undefined
        ? {}
        : {
            entry: {
              ...context.entry,
              holdSites: { ...context.entry.holdSites, [hand]: { site } },
            },
          }),
    },
    side,
    hand,
    off,
  ];
}

export { footwear as readHumanReachFootwear };
