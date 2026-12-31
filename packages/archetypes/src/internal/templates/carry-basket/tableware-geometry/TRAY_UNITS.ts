import type { AutoMovieModelUnit } from "@automovie/interface";


/** The unit of each size of a serving tray, which any model's figure for it shares. */
export const TRAY_UNITS: Readonly<
  Record<"width" | "depth" | "height" | "mass" | "wall", AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
  wall: "m",
};
