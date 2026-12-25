import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";

/** The build of a phone. The sizes are estimates that an author can state over. */
export const PHONE_BUILD: AutoMovieArchetypePhone.IBuild = {
  glass: 0.1,
  corner: 0.15,
  display: { width: 0.94, height: 0.94 },
  lens: { y: 0.9, diameter: 0.16, glass: 0.94 },
  earpiece: { y: 0.92, width: 0.22, height: 0.025, corner: 0.45 },
  microphone: { width: 0.18, depth: 0.5, corner: 0.4 },
  sideButton: {
    at: 0.68,
    length: 0.07,
    breadth: 0.35,
    depth: 0.25,
    travel: 0.08,
    plate: 1.2,
    opening: 1.08,
    room: 1.5,
  },
  selfie: { x: 0.3, y: 0.28, length: 0.35 },
  hold: { y: 0.4, length: 0.6, pinch: 0.02 },
};
