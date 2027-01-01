import type { AutoMovieArchetypeGamepad } from "../../../../templates/props/AutoMovieArchetypeGamepad";

export const GAMEPAD_REFERENCE = {
  width: 0.15,
  bodyDepth: 0.065,
  bodyHeight: 0.035,
  gripDiameter: 0.038,
  gripLength: 0.065,
  stickDiameter: 0.018,
  stickHeight: 0.012,
  stickSpread: 0.06,
  stickTilt: 20,
  dPadSize: 0.022,
  buttonDiameter: 0.008,
  buttonTravel: 0.002,
  controlSpread: 0.045,
  triggerWidth: 0.025,
  triggerLength: 0.018,
  triggerTravel: 20,
  mass: 0.25,
} as const satisfies Readonly<Record<AutoMovieArchetypeGamepad.AuthoredDimension, number>>;
