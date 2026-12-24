import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** Units of the seesaw's rocking beam. */
export const SEESAW_BEAM_UNITS: Readonly<
  Record<AutoMovieArchetypeSeesaw.BeamDimension, AutoMovieModelUnit>
> = {
  length: "m",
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
};
