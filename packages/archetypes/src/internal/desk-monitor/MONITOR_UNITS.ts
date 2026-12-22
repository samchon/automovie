import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";

/** Units of the desk monitor measurements. */
export const MONITOR_UNITS: Readonly<
  Record<AutoMovieArchetypeDeskMonitor.Dimension, AutoMovieModelUnit>
> = {
  panelWidth: "m",
  panelHeight: "m",
  panelThickness: "m",
  bezel: "m",
  standHeight: "m",
  sleeveHeight: "m",
  columnTravel: "m",
  columnWidth: "m",
  baseWidth: "m",
  baseDepth: "m",
  baseThickness: "m",
  tiltBack: "degrees",
  tiltForward: "degrees",
  buttonDiameter: "m",
  buttonTravel: "m",
  screenGap: "m",
  mass: "kg",
};
