import type { AutoMovieArchetypeComputerMouse } from "../../../../templates/props/AutoMovieArchetypeComputerMouse";

export const COMPUTER_MOUSE_REFERENCE = {
  mouse: {
    width: 0.064,
    length: 0.11,
    height: 0.036,
    wheelRadius: 0.012,
    wheelWidth: 0.007,
    clickTravel: 0.001,
    mass: 0.09,
  },
  mousepad: {
    padWidth: 0.25,
    padDepth: 0.21,
    padThickness: 0.004,
    mass: 0.12,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeComputerMouse.Kind, Readonly<Partial<Record<AutoMovieArchetypeComputerMouse.Dimension, number>>>>
>;
