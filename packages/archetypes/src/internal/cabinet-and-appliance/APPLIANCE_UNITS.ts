import type { AutoMovieModelUnit } from "@automovie/interface";

import type { ApplianceDimension } from "./ApplianceDimension";

/** Units of the recorded appliance dimensions. */
export const APPLIANCE_UNITS: Readonly<
  Record<ApplianceDimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  pullHeight: "m",
  cavityHeight: "m",
  cavityWidth: "m",
  cavityDepth: "m",
  door: "m",
  drumFlat: "m",
  drumShell: "m",
  drumHalfAngle: "degrees",
  drumCorner: "m",
  drumDepth: "m",
  lipRadius: "m",
  mass: "kg",
};
