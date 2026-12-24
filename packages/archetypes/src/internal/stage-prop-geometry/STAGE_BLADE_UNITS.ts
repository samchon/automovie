import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";

/** The unit of each size of a padded blade. */
export const STAGE_BLADE_UNITS: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Dimension, "m" | "kg">
> = {
  mass: "kg",
  length: "m",
  gripLength: "m",
  gripDiameter: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  shoulder: "m",
  shoulderWidth: "m",
  tipDiameter: "m",
  guardWidth: "m",
  guardThickness: "m",
  guardDepth: "m",
  edgeStart: "m",
  bowReach: "m",
  bindingWidth: "m",
  bindingDiameter: "m",
};
