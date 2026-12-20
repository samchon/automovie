import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { TRAMPOLINE_BANDS } from "../../internal/training-apparatus/TRAMPOLINE_BANDS";
import { TRAMPOLINE_MARGIN } from "../../internal/training-apparatus/TRAMPOLINE_MARGIN";
import { TRAMPOLINE_UNITS } from "../../internal/training-apparatus/TRAMPOLINE_UNITS";
import { createTrampolineArchetype } from "../../internal/training-apparatus/createTrampolineArchetype";

/** Constructs the trampoline archetype from its recipe. */
export namespace AutoMovieArchetypeTrampoline {
  /**
   * A trampoline: a sprung bed laced inside a frame on legs.
   *
   * It stands on the floor with the middle of the bed over the origin, the bed's
   * length along `Z`. `bed` is the bed's middle at rest, `+Y` up: a jumper
   * bounces anywhere on it, the bed giving under load by the jumping law's
   * force-deflection relation.
   *
   * @param params Installed mass, regulation dimensions and source.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTrampoline.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTrampoline.Affordance,
    AutoMovieArchetypeTrampoline.Dimension
  > {
    return createTrampolineArchetype(params, seed);
  }

  /**
   * The frame's margin around the bed, where the springs run, metres (the
   * norm's frame less its bed, halved).
   */
  export const MARGIN: number = TRAMPOLINE_MARGIN;

  /** The affordance ids: `bed`, the bed's middle at rest, `+Y` up. */
  export type Affordance = "bed";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bed above the floor.
   * - `width`: the bed's, across.
   * - `length`: the bed's, along.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "width" | "length" | "railRadius" | "bedThickness" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TRAMPOLINE_UNITS;

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    railRadius: number;
    bedThickness: number;
    /** The model's id, unique in a scene; `trampoline` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    TRAMPOLINE_BANDS;
}
