import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createDrumKitArchetype } from "../../internal/drum-kit/createDrumKitArchetype";
import { DRUM_UNITS } from "../../internal/drum-kit/DRUM_UNITS";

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
   * Heights are of the seat's top, the snare drum's struck head, the upper
   * hi-hat's lower face, the ride's lower face and the middle of a level pedal.
   * `hiHatGap` parts the open hi-hats; `spacing` sets the floor plan.
   */
  export type Dimension =
    | "throneHeight"
    | "throneDiameter"
    | "bassDiameter"
    | "bassDepth"
    | "snareDiameter"
    | "snareHeight"
    | "tomDiameter"
    | "floorTomDiameter"
    | "hiHatDiameter"
    | "hiHatHeight"
    | "hiHatGap"
    | "cymbalDiameter"
    | "cymbalHeight"
    | "pedalLength"
    | "pedalHeight"
    | "pedalTravel"
    | "spacing"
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

  /** One authored kit in metres, degrees and kilograms; not measured. */
  export const REFERENCE = {
    throneHeight: 0.5,
    throneDiameter: 0.34,
    bassDiameter: 0.56,
    bassDepth: 0.45,
    snareDiameter: 0.36,
    snareHeight: 0.65,
    tomDiameter: 0.3,
    floorTomDiameter: 0.41,
    hiHatDiameter: 0.36,
    hiHatHeight: 0.85,
    hiHatGap: 0.05,
    cymbalDiameter: 0.5,
    cymbalHeight: 1,
    pedalLength: 0.28,
    pedalHeight: 0.07,
    pedalTravel: 12,
    spacing: 0.6,
    mass: 30,
  } as const satisfies Readonly<Record<Dimension, number>>;
}
