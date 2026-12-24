import type { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/**
 * The build of a range. Everything but the zones' diameters is authored.
 *
 * @reference Bosch, PKF675FP2E hob,
 *   https://bosch-home.com/za/en/mkt-product/PKF675FP2E: the four diameters.
 *   Where each stands and its knob are authored.
 */
export const RANGE_BUILD: AutoMovieArchetypeRange.IBuild = {
  bodyColor: APPLIANCE_LOOK.white,
  darkColor: APPLIANCE_LOOK.dark,
  metalColor: APPLIANCE_LOOK.metal,
  knobColor: "#55595f",
  plinth: 0.1,
  fascia: 0.1,
  door: 0.05,
  wall: 0.04,
  gap: 0.003,
  swing: 90,
  rack: { height: 0.2, thickness: 0.01 },
  handle: { length: 0.44, radius: 0.01, mount: 0.006, drop: 0.05, reach: 0.03 },
  knob: { radius: 0.018, length: 0.025, turn: 270 },
  ring: 0.003,
  zones: [
    { diameter: 0.145, x: -1 / 4, z: 1 / 4, knob: -0.3 },
    { diameter: 0.145, x: 1 / 4, z: 1 / 4, knob: -0.1 },
    { diameter: 0.18, x: -1 / 4, z: -1 / 4, knob: 0.1 },
    { diameter: 0.21, x: 1 / 4, z: -1 / 4, knob: 0.3 },
  ],
};
