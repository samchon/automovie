import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";

/** The build of a monitor. All of it is authored: none was measured. */
export const MONITOR_BUILD: AutoMovieArchetypeDeskMonitor.IBuild = {
  bore: 0.84,
  column: 0.8,
  head: { width: 1.6, height: 0.8 },
  bar: { height: 0.6, depth: 0.5 },
  panel: { back: 0.8, glass: 0.15 },
  edge: { base: 0.2, head: 0.08, bar: 0.06 },
  button: 0.35,
  inlet: 0.3,
  standColor: "#2b2d31",
  sleeveColor: "#3a3d42",
  columnColor: "#55595f",
  panelColor: "#1c1e22",
  screenColor: "#3b5b8c",
  buttonColor: "#8a8f96",
};
