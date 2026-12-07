import type { ISanitaryConstructionMixer } from "./ISanitaryConstructionMixer";

/**
 * A basin mixer lever's turn to either side of the middle and its lift from
 * closed to full flow, degrees: GROHE Eurosmart basin mixer technical guide,
 * 50 degrees each side in plan and 39 degrees in elevation
 * (https://digitalassets.reecegroup.com.au/m/17e34382c958ae5c/original/Technical-Guide-GROHE-Eurosmart-New-Basin-Mixer-Chrome-Plated-5-Star.pdf).
 */
export const SANITARY_CONSTRUCTION_MIXER: Readonly<ISanitaryConstructionMixer> = {
  turn: 50,
  lift: 39,
};
