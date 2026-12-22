import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MOUSE_UNITS } from "../../../internal/computer-mouse/MOUSE_UNITS";
import { createMouseArchetype } from "../../../internal/computer-mouse/createMouseArchetype";

/** Declares a desktop mouse, or the mousepad it slides on. */
export namespace AutoMovieArchetypeComputerMouse {
  /**
   * Declare a mouse with its buttons and wheel toward `+Z` and its left button
   * toward `+X`, or a flat pad, resting at height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createMouseArchetype(params, seed);
  }

  /** `mouse`, or the `mousepad` it rests on. */
  export type Kind = "mouse" | "mousepad";

  /**
   * - `bodyGrip`: the hand's grasp of the mouse's sides.
   * - `palmRest`: the rear top the palm rests on.
   * - `leftButton`, `rightButton`: buttons pressed along `-Y`.
   * - `scrollWheel`: the wheel turning about model `X`.
   * - `baseSlide`: the underside that slides over the desk or pad.
   * - `padSurface`: a mousepad's writing face.
   */
  export type Affordance =
    | "bodyGrip"
    | "palmRest"
    | "leftButton"
    | "rightButton"
    | "scrollWheel"
    | "baseSlide"
    | "padSurface";

  /** A mouse's sizes and button travel, or a pad's sizes, and the mass. */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "wheelRadius"
    | "wheelWidth"
    | "clickTravel"
    | "padWidth"
    | "padDepth"
    | "padThickness"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOUSE_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { mouse: {}, mousepad: {} };

  /** One authored layout of each kind, in metres and kilograms; not measured. */
  export const REFERENCE = {
    mouse: {
      width: 0.064,
      length: 0.11,
      height: 0.036,
      wheelRadius: 0.012,
      wheelWidth: 0.007,
      clickTravel: 0.001,
      mass: 0.09,
    },
    mousepad: {
      padWidth: 0.25,
      padDepth: 0.21,
      padThickness: 0.004,
      mass: 0.12,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;
}
