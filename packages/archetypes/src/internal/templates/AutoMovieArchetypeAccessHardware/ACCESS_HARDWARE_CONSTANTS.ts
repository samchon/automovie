import type { AutoMovieModelUnit } from "@automovie/interface";

const ACCESS_HARDWARE_BLADE_CORNERS: readonly { readonly along: number; readonly across: number }[] = [
  { along: 0, across: -0.5 }, { along: 0.92, across: -0.5 }, { along: 1, across: -0.1 }, { along: 0.9, across: 0.2 },
  { along: 0.82, across: -0.05 }, { along: 0.74, across: 0.3 }, { along: 0.66, across: 0.05 }, { along: 0.58, across: 0.35 },
  { along: 0.5, across: -0.1 }, { along: 0.42, across: 0.3 }, { along: 0.34, across: 0.1 }, { along: 0.26, across: 0.5 },
  { along: 0, across: 0.5 },
];
const ACCESS_HARDWARE_BUILD = {
  cardCorner: 0.06, cardPinch: 0.8, cardTap: 0.2,
  bowCorner: 0.35, bowHole: 0.17, bowHolePlace: 0.25, gripPlace: 0.2, blade: ACCESS_HARDWARE_BLADE_CORNERS,
  keyHeight: 0.2, keyBevel: 0.04, readerWidth: 0.8, readerHeight: 0.1, readerBevel: 0.02, housingBevel: 0.15,
  plateBevel: 0.2, collarOuter: 1.3, collarInner: 1.06, collarHeight: 0.4,
} as const;
const ACCESS_HARDWARE_COLORS = {
  bow: "#c8a24a", blade: "#b9bcc2", card: "#e8e8e8", housing: "#3a3d42", reader: "#15171a",
  key: "#c9ccd0", enter: "#4f9a5b", plate: "#d8d5cc", collar: "#5b5f66", button: "#8a8f96",
} as const;
const ACCESS_HARDWARE_UNITS: Readonly<Record<
  | "bowSize" | "bladeLength" | "bladeWidth" | "keyThickness" | "cardWidth" | "cardHeight" | "cardThickness"
  | "plateWidth" | "plateHeight" | "plateDepth" | "keySize" | "keyPitch" | "buttonDiameter" | "buttonDepth" | "travel" | "mass",
  AutoMovieModelUnit
>> = {
  bowSize: "m", bladeLength: "m", bladeWidth: "m", keyThickness: "m",
  cardWidth: "m", cardHeight: "m", cardThickness: "m",
  plateWidth: "m", plateHeight: "m", plateDepth: "m", keySize: "m", keyPitch: "m",
  buttonDiameter: "m", buttonDepth: "m", travel: "m", mass: "kg",
};
const ACCESS_HARDWARE_REFERENCE = {
  key: { bowSize: 0.022, bladeLength: 0.035, bladeWidth: 0.008, keyThickness: 0.0025, mass: 0.008 },
  keycard: { cardWidth: 0.0856, cardHeight: 0.05398, cardThickness: 0.00076, mass: 0.005 },
  accessKeypad: { plateWidth: 0.09, plateHeight: 0.14, plateDepth: 0.02, keySize: 0.018, keyPitch: 0.025, travel: 0.001, mass: 0.25 },
  doorbell: { plateWidth: 0.06, plateHeight: 0.09, plateDepth: 0.015, buttonDiameter: 0.02, buttonDepth: 0.006, travel: 0.0015, mass: 0.08 },
} as const;

export const ACCESS_HARDWARE_CONSTANTS = { ACCESS_HARDWARE_BLADE_CORNERS, ACCESS_HARDWARE_BUILD, ACCESS_HARDWARE_COLORS, ACCESS_HARDWARE_UNITS, ACCESS_HARDWARE_REFERENCE };
