import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * One kit in metres, degrees and kilograms. The drums are Yamaha's shell pack
 * SBP2F5 without its second tom: bass drum 22 x 17 in, floor tom 16 x 15 in,
 * tom 12 x 8 in, snare drum 14 x 5.5 in. The cymbals, the throne, the pedals,
 * every place and the mass are estimates.
 *
 * @reference [Yamaha Stage Custom Birch](https://usa.yamaha.com/products/musical_instruments/drums/ac_drums/drum_sets/stage_custom_birch/specs.html):
 *   SBP2F5 shell pack drum dimensions
 */
export const DRUM_KIT_REFERENCE = {
  throneHeight: 0.5,
  throneDiameter: 0.34,
  bassDiameter: 22 * INCH,
  bassDepth: 17 * INCH,
  snareDiameter: 14 * INCH,
  snareDepth: 5.5 * INCH,
  snareHeight: 0.65,
  tomDiameter: 12 * INCH,
  tomDepth: 8 * INCH,
  tomHeight: 0.82,
  floorTomDiameter: 16 * INCH,
  floorTomDepth: 15 * INCH,
  hiHatDiameter: 0.36,
  hiHatHeight: 0.85,
  hiHatGap: 0.05,
  cymbalDiameter: 0.5,
  rideHeight: 1,
  crashHeight: 1.15,
  pedalLength: 0.28,
  pedalHeight: 0.07,
  pedalTravel: 12,
  standDiameter: 0.024,
  standSpread: 0.2,
  snareSide: 0.27,
  snareBack: 0.27,
  tomSide: 0.19,
  tomFront: 0.21,
  floorTomSide: 0.45,
  floorTomBack: 0.27,
  hiHatSide: 0.6,
  hiHatBack: 0.27,
  rideSide: 0.6,
  rideFront: 0.12,
  crashSide: 0.48,
  crashFront: 0.45,
  throneBack: 0.6,
  mass: 30,
} as const satisfies Readonly<Record<AutoMovieArchetypeDrumKit.Dimension, number>>;
