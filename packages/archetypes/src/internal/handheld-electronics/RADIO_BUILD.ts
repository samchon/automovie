import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";

/** The build of a two-way radio. The sizes are estimates that an author can state over. */
export const RADIO_BUILD: AutoMovieArchetypeRadio.IBuild = {
  face: 0.12,
  corner: 0.08,
  grille: { slots: 7, y: 0.6, width: 0.6, pitch: 0.035, slot: 0.014 },
  talk: {
    at: 0.68,
    length: 0.2,
    breadth: 0.35,
    depth: 0.1,
    travel: 0.04,
    plate: 1.2,
    opening: 1.08,
    room: 1.5,
  },
  antenna: { x: -0.32, diameter: 0.17, length: 1 },
  volume: { x: 0.32, diameter: 0.18, height: 0.09, travel: 270 },
  channel: { x: 0.06, diameter: 0.24, height: 0.08, travel: 300 },
  pointer: { y: 0.25, width: 0.08, length: 0.4 },
};
