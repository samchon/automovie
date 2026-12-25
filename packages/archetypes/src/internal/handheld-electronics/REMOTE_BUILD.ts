import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";

/** The build of a remote. The sizes are estimates that an author can state over. */
export const REMOTE_BUILD: AutoMovieArchetypeRemote.IBuild = {
  face: 0.35,
  corner: 0.2,
  travel: 0.06,
  room: 1.5,
  cap: 0.94,
  button: { y: 0.75, diameter: 0.55 },
  keys: { columns: 2, rows: 3, y: 0.55, across: 0.4, down: 0.35, diameter: 0.3 },
  hold: { y: 0.4, length: 0.6, pinch: 0.02 },
};
