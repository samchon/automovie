import type { AutoMovieArchetypeChoppingBlock } from "../../../models/props/equipment/AutoMovieArchetypeChoppingBlock";
import type { AutoMovieArchetypeCigarette } from "../../../models/props/equipment/AutoMovieArchetypeCigarette";
import type { AutoMovieArchetypeSnorkel } from "../../../models/props/equipment/AutoMovieArchetypeSnorkel";
import type { AutoMovieArchetypeCleaning } from "../../../models/props/household/AutoMovieArchetypeCleaning";
import type { AutoMovieArchetypeFood } from "../../../models/props/household/AutoMovieArchetypeFood";
import type { AutoMovieArchetypeUmbrella } from "../../../models/props/household/AutoMovieArchetypeUmbrella";

/** Synthetic authored measurements for handheld accessory inspection fixtures. */
export const ACCESSORY_INPUTS = {
  choppingBlock: {
    radius: 0.2,
    height: 0.55,
    mass: 35,
  } satisfies Omit<AutoMovieArchetypeChoppingBlock.IParams, "location" | "id">,
  cleaning: {
    sponge: {
      kind: "sponge",
      mass: 0.012,
    } satisfies Omit<AutoMovieArchetypeCleaning.IParams, "location" | "id">,
  },
  smoking: {
    cigarette: {
      length: 0.084,
      diameter: 0.0079,
      filter: 0.025,
      mass: 0.0009,
    } satisfies Omit<AutoMovieArchetypeCigarette.IParams, "location" | "id">,
  },
  snorkel: {
    length: 0.36,
    mass: 0.15,
  } satisfies Omit<AutoMovieArchetypeSnorkel.IParams, "location" | "id">,
  umbrella: {
    gripDiameter: 0.035,
  } satisfies Omit<AutoMovieArchetypeUmbrella.IParams, "location" | "id" | "open">,
  food: {
    bread: {
      kind: "bread",
      length: 0.3,
      width: 0.11,
      height: 0.08,
      tearTravel: 0.13,
      mass: 0.6,
    } satisfies Omit<
      Extract<AutoMovieArchetypeFood.IParams, { kind: "bread" }>,
      "location" | "id"
    >,
    drumstick: {
      kind: "drumstick",
      length: 0.12,
      diameter: 0.045,
    } satisfies Omit<
      Extract<AutoMovieArchetypeFood.IParams, { kind: "drumstick" }>,
      "location" | "id"
    >,
  },
} as const;
