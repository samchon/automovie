import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";

/** Each magazine dimension's unit. */
export const MAGAZINE_UNITS: Readonly<
  Record<AutoMovieArchetypeMagazine.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  depth: "m",
  mass: "kg",
  wall: "m",
  basePlate: "m",
  flange: "m",
  curve: "m",
  lip: "m",
  lipLength: "m",
  follower: "m",
  followerDrop: "m",
  roundDiameter: "m",
  roundLength: "m",
  noseLength: "m",
  rounds: "kg",
};
