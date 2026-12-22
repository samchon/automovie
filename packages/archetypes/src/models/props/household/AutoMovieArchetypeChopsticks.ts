import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createChopsticksArchetype } from "../../../internal/handheld-accessories/createChopsticksArchetype";

/** Constructs a fixed lower chopstick and one hinged upper chopstick. */
export namespace AutoMovieArchetypeChopsticks {
  /**
   * Build two equal wooden sticks around the fixed lower stick's `+Z` axis.
   *
   * The upper stick pivots one third along its shaft around `+X`. It closes
   * through 12 degrees at `pinch`, when both rods meet at the fixed `tips`
   * socket. The grip stays one third along the lower stick. `index` is the
   * index pad's contact on the upper stick ahead of the fulcrum at the front
   * of the grip span, on its side away from the lower stick, riding `pinch`.
   *
   * @param params Source location and optional scene ID, defaulting to `chopsticks`.
   * @returns The chopsticks declaration with its grip, hinge, pad and tip contact.
   */
  export function create(
    params: AutoMovieArchetypeChopsticks.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChopsticks.Affordance,
    AutoMovieArchetypeChopsticks.Dimension
  > {
    return createChopsticksArchetype(params);
  }

  /**
   * Fixed `grip`, upper-stick `pinch` hinge, the `index` pad riding it and the
   * fixed `tips` contact socket.
   */
  export type Affordance = "pinch" | "grip" | "index" | "tips";

  /** Both rods' length and diameter in metres, and pair mass in kilograms. */
  export type Dimension = "length" | "diameter" | "mass";

  /** Source location and scene ID of the fixed-size pair. */
  export interface IParams {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `chopsticks`. */
    id?: string;
  }

  /** Recipe measurements for the pair's wooden rods and upper-stick travel. */
  export interface ISize {
    /** Length of each rod, 0.24 metres. */
    length: number;

    /** Diameter of both rods, 0.006 metres. */
    diameter: number;

    /** Upper-stick travel from rest toward the lower stick, 12 degrees. */
    spread: number;

    /** Total pair mass of 0.02 kilograms. */
    mass: number;
  }
}
