import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";

/**
 * The build of a mouse and its pad. All of it is authored: none was measured.
 *
 * The top rises to the palm, steps down where the buttons begin and falls under
 * them.
 */
export const MOUSE_BUILD: AutoMovieArchetypeComputerMouse.IBuild = {
  padColor: "#25282d",
  bodyColor: "#2c2f33",
  buttonColor: "#44484f",
  wheelColor: "#8a8f96",
  heel: [
    { z: -0.5, side: 0.3, top: 0.14, height: 0.4 },
    { z: -0.4, side: 0.43, top: 0.2, height: 0.8 },
    { z: -0.15, side: 0.5, top: 0.22, height: 1 },
    { z: 0.08, side: 0.48, top: 0.22, height: 0.92 },
    { z: 0.1, side: 0.47, top: 0.43, height: 0.76 },
  ],
  plates: {
    back: { z: 0.11, side: 0.47, top: 0.43, height: 0.75 },
    front: { z: 0.49, side: 0.47, top: 0.43, height: 0.37 },
    thickness: 0.12,
    shoulder: 0.37,
    finger: { across: 0.24, along: 0.36 },
  },
  nose: { z: 0.5, side: 0.47, top: 0.43, height: 0.36 },
  flank: [
    { height: 0, side: 0.88, top: 0 },
    { height: 0.3, side: 1, top: 0 },
    { height: 0.65, side: 0.97, top: 0 },
    { height: 0.9, side: 0.3, top: 0.7 },
  ],
  hold: { along: -0.1, length: 0.5 },
  palm: { along: -0.15, width: 0.44, length: 0.3 },
  slide: { width: 0.7, length: 0.8 },
  wheel: { along: 0.25, proud: 0.25, slot: 1.4 },
  corner: 0.06,
};
