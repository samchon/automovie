import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { BOW_BRACE } from "../stage-prop-geometry/BOW_BRACE";
import { BOW_DRAW_LENGTH } from "../stage-prop-geometry/BOW_DRAW_LENGTH";
import { BOW_STRING } from "../stage-prop-geometry/BOW_STRING";

const EVERY = {
  riserColor: "#8a5a2b",
  limbColor: "#a8743f",
  nockColor: "#c9a227",
  stringColor: "#e8e1cf",
  string: BOW_STRING,
} as const;

/** A bow whose limbs work from the ends of a rigid riser; its thickness is authored. */
const RISER = { ...EVERY, riser: 1.1, brace: null, surface: null } as const;

/** Each hand bow's build where its author gives none. */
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
    brace: BOW_BRACE,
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
