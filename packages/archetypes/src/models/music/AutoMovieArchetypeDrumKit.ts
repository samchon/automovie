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
   * `+Z`.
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
   * - `hiHat`, `rideCymbal`, `crashCymbal`: the cymbals' tops.
   * - `kickPedal`, `hiHatPedal`: hinges at the heels, pressing the toes down.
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
    | "hiHatPedal";

  /** Sizes in metres and the mass in kilograms. */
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
    | "cymbalDiameter"
    | "cymbalHeight"
    | "pedalLength"
    | "pedalHeight"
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

  /** One authored kit in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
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
    cymbalDiameter: 0.5,
    cymbalHeight: 1,
    pedalLength: 0.28,
    pedalHeight: 0.07,
    spacing: 0.6,
    mass: 30,
  };
}
