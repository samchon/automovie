import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";

/** The unit of each dimension of a lever machine. */
export const LEVER_MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeLeverMachine.Dimension, AutoMovieModelUnit>
> = {
  tube: "m", mass: "kg",
  seatHeight: "m", seatWidth: "m", seatDepth: "m", seatThickness: "m",
  backLength: "m", backThickness: "m", lean: "degrees", backRise: "m",
  holdSpacing: "m", holdHeight: "m", holdLength: "m", hold: "m",
  pivotHeight: "m", pivotAhead: "m", front: "m", axle: "m",
  arm: "m", armSpacing: "m", armStart: "degrees", travel: "degrees",
  roller: "m", handleLength: "m", handleDiameter: "m",
  lapRise: "m", lapBehind: "m", lap: "m", lapPost: "m",
  stackMass: "kg", selected: "kg", stackWidth: "m", stackDepth: "m", stackHeight: "m",
  rise: "m", behind: "m", top: "m", lifted: "m", resting: "m", rod: "m", rodSpacing: "m", cable: "m",
};
