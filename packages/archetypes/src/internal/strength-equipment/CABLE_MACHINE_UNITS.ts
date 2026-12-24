import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";

/** The unit of each dimension of a cable machine. */
export const CABLE_MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeCableMachine.Dimension, AutoMovieModelUnit>
> = {
  height: "m", width: "m", depth: "m", tube: "m", mass: "kg", spacing: "m",
  stackMass: "kg", selected: "kg", stackWidth: "m", stackDepth: "m", stackHeight: "m", ratio: "",
  low: "m", high: "m", reach: "m", pulley: "m", cable: "m", hang: "m", draw: "m",
  rod: "m", rodSpacing: "m", carriageHeight: "m", carriageDepth: "m", pulleyWidth: "m", pulleyArm: "m",
  handleLength: "m", handleDiameter: "m", yoke: "m", hands: "m", hand: "m",
  seatHeight: "m", seatWidth: "m", seatDepth: "m", seatThickness: "m", seatAhead: "m",
  padRise: "m", padAhead: "m", padDiameter: "m", padPost: "m",
  plateAhead: "m", plateRise: "m", plateWidth: "m", plateLength: "m", plateThickness: "m",
  plateGap: "m", plateTilt: "degrees",
  shift: "m", lift: "m", lifted: "m", resting: "m",
};
