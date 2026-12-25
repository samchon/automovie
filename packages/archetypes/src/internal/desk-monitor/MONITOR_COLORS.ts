import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";

/** Authored colors of a monitor on its stand; none was matched to a product. */
export const MONITOR_COLORS: Readonly<
  Record<AutoMovieArchetypeDeskMonitor.Colored, string>
> = {
  stand: "#2b2d31",
  sleeve: "#3a3d42",
  column: "#55595f",
  panel: "#1c1e22",
  screen: "#3b5b8c",
  button: "#8a8f96",
};
