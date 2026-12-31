import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBattleRope } from "../../../../templates/gym/AutoMovieArchetypeBattleRope";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BATTLE_ROPE_UNITS } from "./BATTLE_ROPE_UNITS";

type Dimension = AutoMovieArchetypeBattleRope.Dimension;
const reach = quantity<Dimension>("reach");
const hand = quantity<Dimension>("hand");
const height = quantity<Dimension>("height");
const level = scaled(0.5, quantity<Dimension>("handleDiameter"));
const round = scaled(0.5, quantity<Dimension>("post"));
const apart = scaled(0.5, quantity<Dimension>("spread"));

/** A handle slides along the run. Its offsets across and below the post stay fixed. */
export const BATTLE_ROPE_DRAW = {
  family: "battleRope",
  units: BATTLE_ROPE_UNITS,
  limits: {
    ...authoredLimits<Dimension>(BATTLE_ROPE_UNITS, {
      length: "The rope has two ends.",
      diameter: "The rope is round.",
      mass: "The rope is weighed.",
      height: "The rope goes round its anchor over the floor.",
      post: "The rope goes round something.",
      slack: "The rope waves only while it is slack.",
      hand: "A hand closes on the handle.",
    }),
    spread: {
      ...authoredLimit<Dimension>("m", "The two handles lie apart."),
      minimum: "post", open: undefined,
    },
    handleDiameter: {
      ...authoredLimit<Dimension>("m", "The handle is the rope's end in a sleeve."),
      minimum: "diameter", open: undefined,
    },
  },
  laws: {
    half: scaled(0.5, quantity<Dimension>("length")),
    reach: difference(difference(quantity<Dimension>("half"), hand), quantity<Dimension>("slack")),
    aside: difference(apart, round),
    fall: difference(height, level),
    taut: { type: "distance", offsets: ["aside", "fall", "reach"] },
    cord: difference(quantity<Dimension>("half"), hand),
    transverse: { type: "distance", offsets: ["aside", "fall"] },
    extended: { type: "offset", distance: "cord", perpendicular: "transverse", sense: "positive" },
    pay: difference(quantity<Dimension>("extended"), reach),
    gather: difference(reach, hand),
  },
  constraints: [
    { terms: { hand: 1, reach: -1 }, maximum: 0, reason: "The handles lie before the anchor." },
    { terms: { taut: 1, hand: 1, half: -1 }, maximum: 0, reason: "Each half reaches its handle from the anchor." },
  ],
} satisfies IAutoMovieModelDraw<Dimension>;
