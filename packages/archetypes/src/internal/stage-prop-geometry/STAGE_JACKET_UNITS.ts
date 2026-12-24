import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";

/** The unit of each size of a stage jacket. */
export const STAGE_JACKET_UNITS: Readonly<
  Record<AutoMovieArchetypeStageJacket.Dimension, "m" | "kg">
> = {
  mass: "kg",
  width: "m",
  depth: "m",
  length: "m",
  sleeveWidth: "m",
  sleeveLength: "m",
  zipTravel: "m",
  wall: "m",
  backRoom: "m",
  frontWidth: "m",
  collarHeight: "m",
  collarDiameter: "m",
  collarLength: "m",
  zipStop: "m",
  pullWidth: "m",
  pullHeight: "m",
  pocketAcross: "m",
  pocketDrop: "m",
  pocketWidth: "m",
  pocketMouth: "m",
  pocketDepth: "m",
  pocketRoom: "m",
  lining: "m",
  shoulderSeam: "m",
};
