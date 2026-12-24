import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { BOW_DRAW_LENGTH } from "../stage-prop-geometry/BOW_DRAW_LENGTH";

/** The string's radius is half the Mary Rose arrow nocks' median 3 mm width, the slot it fills. */
const EVERY = {
  riserColor: "#8a5a2b",
  limbColor: "#a8743f",
  nockColor: "#c9a227",
  stringColor: "#e8e1cf",
  string: 0.0015,
} as const;

/** A bow whose limbs work from the ends of a rigid riser; its thickness is authored. */
const RISER = { ...EVERY, riser: 1.1, brace: null, surface: null } as const;

/**
 * Each hand bow's build where its author gives none.
 *
 * @reference Glasgow Archers, Brace Height,
 *   https://glasgowarchers1948.co.uk/2024/08/23/brace-height/: the longbow's
 *   brace, one inch to each foot of the bow.
 */
export const HAND_BOW_BUILD: Readonly<
  Record<
    Exclude<AutoMovieArchetypeBow.Kind, "crossbow">,
    Readonly<AutoMovieArchetypeBow.IHandBow>
  >
> = {
  longbow: {
    ...EVERY,
    name: "longbow",
    riser: null,
    brace: 1 / 12,
    surface: "wood",
    drawLength: BOW_DRAW_LENGTH.longbow,
  },
  recurve: {
    ...RISER,
    name: "recurve bow",
    drawLength: BOW_DRAW_LENGTH.recurve,
  },
  horseBow: {
    ...RISER,
    name: "horse bow",
    drawLength: BOW_DRAW_LENGTH.horseBow,
  },
};
