import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { OVERHEAD_BIN_REFERENCE } from "../../../internal/overhead-bin/OVERHEAD_BIN_REFERENCE";
import { OVERHEAD_BIN_UNITS } from "../../../internal/overhead-bin/OVERHEAD_BIN_UNITS";
import { createOverheadBinArchetype } from "../../../internal/overhead-bin/createOverheadBinArchetype";

/** Declares an overhead luggage bin with a lifting door. */
export namespace AutoMovieArchetypeOverheadBin {
  /**
   * Declare a bin over the floor origin, its open front toward `+Z` and its
   * underside `mountHeight` up.
   *
   * The shell is round at its two rear corners. The door bulges forward from the
   * shell's open front, hangs from the top's front edge and lifts up and out. Its
   * push latch stands on the door's foremost line, halfway up.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed, unused: every dimension is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeOverheadBin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeOverheadBin.Affordance,
    AutoMovieArchetypeOverheadBin.Dimension
  > {
    return createOverheadBinArchetype(params, seed);
  }

  /**
   * - `doorHinge`: the door's hinge along `-X` at its top edge, 100 degrees up
   *   and out.
   * - `latch`: the push button on the door face, pressed along `-Y` of its
   *   frame.
   * - `opening`: the shell's front opening inside its walls, `+Z` through.
   * - `shelfSurface`: the level floor of the bin where luggage rests, from the
   *   opening back to the rounded rear corner, `+Y` up.
   */
  export type Affordance = "doorHinge" | "latch" | "opening" | "shelfSurface";

  /**
   * Outer `width`, `height` and `depth` of the shell, `wall` thickness of shell
   * and door, `bulge` of the door in front of the shell, `mountHeight` of the
   * underside, the latch's `latchWidth`, `latchHeight`, `latchDepth` proud of
   * the door and `latchTravel`, all metres, and `mass` in kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "wall"
    | "bulge"
    | "mountHeight"
    | "latchWidth"
    | "latchHeight"
    | "latchDepth"
    | "latchTravel"
    | "mass";

  /** Metres for lengths, kilograms for mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    OVERHEAD_BIN_UNITS;

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `overheadBin`. */
    id?: string;
  }

  /** No measured range was read; every dimension is stated. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored layout, not measured from any aircraft. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    OVERHEAD_BIN_REFERENCE;
}
