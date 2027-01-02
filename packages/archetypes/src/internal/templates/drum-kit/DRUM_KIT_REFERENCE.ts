import { DRUM_KIT_INCH } from "./DRUM_KIT_INCH";
import type { AutoMovieArchetypeDrumKit } from "../../../templates/music/AutoMovieArchetypeDrumKit";

export const DRUM_KIT_REFERENCE = {
  throneHeight: 0.5, throneDiameter: 0.34, bassDiameter: 22 * DRUM_KIT_INCH, bassDepth: 17 * DRUM_KIT_INCH,
  snareDiameter: 14 * DRUM_KIT_INCH, snareDepth: 5.5 * DRUM_KIT_INCH, snareHeight: 0.65, tomDiameter: 12 * DRUM_KIT_INCH,
  tomDepth: 8 * DRUM_KIT_INCH, tomHeight: 0.82, floorTomDiameter: 16 * DRUM_KIT_INCH, floorTomDepth: 15 * DRUM_KIT_INCH,
  hiHatDiameter: 0.36, hiHatHeight: 0.85, hiHatGap: 0.05, cymbalDiameter: 0.5,
  rideHeight: 1, crashHeight: 1.15, pedalLength: 0.28, pedalHeight: 0.07, pedalTravel: 12,
  standDiameter: 0.024, standSpread: 0.2, snareSide: 0.27, snareBack: 0.27, tomSide: 0.19,
  tomFront: 0.21, floorTomSide: 0.45, floorTomBack: 0.27, hiHatSide: 0.6, hiHatBack: 0.27,
  rideSide: 0.6, rideFront: 0.12, crashSide: 0.48, crashFront: 0.45, throneBack: 0.6, mass: 30,
} as const satisfies Readonly<Record<AutoMovieArchetypeDrumKit.Dimension, number>>;
