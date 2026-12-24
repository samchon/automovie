import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";

/** The unit of each size of a stage shoe or sock. */
export const STAGE_FOOTWEAR_UNITS: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Dimension, "m" | "kg">
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
  wall: "m",
  soleThickness: "m",
  toeDepth: "m",
  heelSeat: "m",
  pullRise: "m",
  pullBack: "m",
  pullSpan: "m",
  pullDiameter: "m",
  stayDiameter: "m",
};
