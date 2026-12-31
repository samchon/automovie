import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSuspensionTrainer } from "../../../../templates/gym/AutoMovieArchetypeSuspensionTrainer";

/** The unit of each dimension of a suspension trainer. */
export const SUSPENSION_TRAINER_UNITS: Readonly<
  Record<AutoMovieArchetypeSuspensionTrainer.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  anchor: "m",
  length: "m",
  spread: "m",
  webbing: "m",
  thickness: "m",
  yoke: "m",
  handleLength: "m",
  handleDiameter: "m",
  cradle: "m",
  mass: "kg",
  halfSpread: "m",
  drop: "m",
  strap: "m",
  gather: "m",
};
