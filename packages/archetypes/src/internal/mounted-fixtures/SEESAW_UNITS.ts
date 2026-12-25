import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** Units recorded in the model's draw provenance. */
export const SEESAW_UNITS: Readonly<
  Record<AutoMovieArchetypeSeesaw.Dimension, AutoMovieModelUnit>
> = {
  pivot: "m",
  length: "m",
  postWidth: "m",
  beamWidth: "m",
  beamDepth: "m",
  seatWidth: "m",
  seatDepth: "m",
  seatThickness: "m",
  handleRise: "m",
  handleInset: "m",
  handleDiameter: "m",
  gripOffset: "m",
  gripLength: "m",
  mass: "kg",
  beamMass: "kg",
};
