import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";

/** The build of a monitor. The sizes are estimates that an author can state over. */
export const MONITOR_BUILD: AutoMovieArchetypeDeskMonitor.IBuild = {
  bore: 0.84,
  column: 0.8,
  head: { width: 1.6, height: 0.8 },
  bar: { height: 0.6, depth: 0.5 },
  panel: { back: 0.8, glass: 0.15 },
  edge: { base: 0.2, head: 0.08, bar: 0.06 },
  button: 0.35,
  cap: 0.5,
  inlet: 0.3,
};
