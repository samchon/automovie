import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/** The build of a window, authored; no maker's window was measured. */
export const WINDOW_BUILD: AutoMovieArchetypeWindow.IBuild = {
  frameColor: "#d8d2c4",
  glassColor: "#a9c8d8",
  handleColor: "#55595f",
  rail: 0.08,
  depth: 0.03,
  pane: 0.003175,
  wall: 0.12,
  frame: 0.1,
  handle: {
    radius: 0.008,
    length: 0.1,
    inset: 0.07,
    rise: 0.04,
    stand: 0.02,
    mount: 0.005,
  },
};
