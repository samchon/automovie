import type { IStandingFittings } from "./IStandingFittings";

/** The straps and the stop button where the author states none. Authored. */
export const STANDING_BUILD: Readonly<IStandingFittings.IBuild> = {
  strap: {
    drop: 0.25,
    bar: 0.011,
    half: 0.07,
    shoulder: 0.065,
    top: 0.1,
    crown: 0.025,
    band: { width: 0.004, depth: 0.035 },
    collar: { length: 0.045, wall: 0.005, fit: 0.0005 },
    swing: 30,
  },
  button: {
    housing: { height: 0.09, width: 0.07, depth: 0.022 },
    below: 0.15,
    bezel: { outer: 0.029, inner: 0.0215, height: 0.01 },
    cap: { radius: 0.02, back: 0.006, face: 0.015 },
    press: 0.004,
  },
  railColor: "#bfc8ce",
  strapColor: "#2d343a",
  housingColor: "#e5b229",
  bezelColor: "#2d343a",
  buttonColor: "#c23b30",
};
