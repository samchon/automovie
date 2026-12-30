import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { quotient } from "../authored-measures/quotient";

const END_HEIGHT = quotient<never>(2, 3);

/** The making of a controller. The sizes are estimates that an author can state over. */
export const GAMEPAD_BUILD: AutoMovieArchetypeGamepad.IBuild = {
  trigger: {
    root: { tall: END_HEIGHT, middle: 0.6 },
    crest: { along: 0.6, tall: 1, middle: 0.56 },
    tip: { tall: END_HEIGHT, middle: 0.46 },
  },
  edge: 0.9,
  lower: 0.25,
  upper: 0.8,
  corner: 0.25,
  handleRoot: 0.9,
  ring: 1.2,
  ringBore: 1.04,
  ringHeight: 0.06,
  gimbal: 0.5,
  shaft: 0.4,
  cap: 0.25,
  key: 0.12,
  arm: 0.3,
  armGap: 0.01,
  armBevel: 0.02,
  hubHeight: 0.08,
  hubBevel: 0.01,
  buttonSpread: 1.1,
  triggerRoot: 0.44,
  triggerCorner: 0.14,
  faceWidth: 0.9,
  faceLength: 0.5,
};
