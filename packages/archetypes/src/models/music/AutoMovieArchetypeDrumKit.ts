import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createDrumKitArchetype } from "../../internal/drum-kit/createDrumKitArchetype";
import { DRUM_UNITS } from "../../internal/drum-kit/DRUM_UNITS";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** Declares the seated drum kit of a band. */
export namespace AutoMovieArchetypeDrumKit {
  /**
   * Declare a kit standing on height zero for a right-handed drummer who faces
   * `+Z`, the bass drum's batter head at `Z` zero.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createDrumKitArchetype(params, seed);
  }

  /**
   * - `seat`: the throne's top.
   * - `snare`, `tomHigh`, `tomFloor`: the drum heads a stick strikes.
   * - `bassDrum`: the batter head the beater strikes, facing `-Z`.
   * - `hiHat`, `rideCymbal`, `crashCymbal`: the bow of each cymbal on the
   *   drummer's side, between its bell and its edge.
   * - `kickPedal`, `hiHatPedal`: hinges at the heels, pressing the toes down.
   * - `kickBeater`: the beater's swing onto the batter head; follows
   *   `kickPedal`.
   * - `hiHatRod`: the upper hi-hat's way down onto the lower one; follows
   *   `hiHatPedal`.
   */
  export type Affordance =
    | "seat"
    | "snare"
    | "tomHigh"
    | "tomFloor"
    | "bassDrum"
    | "hiHat"
    | "rideCymbal"
    | "crashCymbal"
    | "kickPedal"
    | "hiHatPedal"
    | "kickBeater"
    | "hiHatRod";

  /**
   * Sizes in metres, `pedalTravel` in degrees and the mass in kilograms.
   * Heights are of the seat's top, the struck heads of the snare drum and
   * the high tom, the upper hi-hat's lower face, both hung cymbals' lower faces and the middle of a
   * level pedal. `hiHatGap` parts the open hi-hats. `standDiameter` is of every
   * stand's column and `standSpread` how far a cymbal stand's feet reach.
   *
   * Each piece stands where its author puts its middle: `Side` to the drummer's
   * side it belongs to, `Back` behind the batter head and `Front` before it. The
   * snare, high tom, hi-hat and crash stand to the left, the floor tom and ride
   * to the right. The kick pedal stands under its beater and the hi-hat's under
   * its column. Nothing moves a piece out of another's way.
   */
  export type Dimension =
    | "throneHeight"
    | "throneDiameter"
    | "bassDiameter"
    | "bassDepth"
    | "snareDiameter"
    | "snareDepth"
    | "snareHeight"
    | "tomDiameter"
    | "tomDepth"
    | "tomHeight"
    | "floorTomDiameter"
    | "floorTomDepth"
    | "hiHatDiameter"
    | "hiHatHeight"
    | "hiHatGap"
    | "cymbalDiameter"
    | "rideHeight"
    | "crashHeight"
    | "pedalLength"
    | "pedalHeight"
    | "pedalTravel"
    | "standDiameter"
    | "standSpread"
    | "snareSide"
    | "snareBack"
    | "tomSide"
    | "tomFront"
    | "floorTomSide"
    | "floorTomBack"
    | "hiHatSide"
    | "hiHatBack"
    | "rideSide"
    | "rideFront"
    | "crashSide"
    | "crashFront"
    | "throneBack"
    | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRUM_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /**
   * One kit in metres, degrees and kilograms. The drums are Yamaha's shell pack
   * SBP2F5 without its second tom: bass drum 22 x 17 in, floor tom 16 x 15 in,
   * tom 12 x 8 in, snare drum 14 x 5.5 in. The cymbals, the throne, the pedals,
   * every place and the mass are authored, not measured.
   *
   * @reference https://usa.yamaha.com/products/musical_instruments/drums/ac_drums/drum_sets/stage_custom_birch/specs.html
   */
  export const REFERENCE = {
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
  } as const satisfies Readonly<Record<Dimension, number>>;
}
