import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBattleRope } from "../../../../templates/gym/AutoMovieArchetypeBattleRope";

/** The unit of each dimension of a battle rope. */
export const BATTLE_ROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeBattleRope.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  height: "m",
  post: "m",
  spread: "m",
  slack: "m",
  hand: "m",
  handleDiameter: "m",
  half: "m",
  reach: "m",
  aside: "m",
  fall: "m",
  taut: "m",
  cord: "m",
  transverse: "m",
  extended: "m",
  pay: "m",
  gather: "m",
};
