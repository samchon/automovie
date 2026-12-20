import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation } from "@automovie/interface";

import { SPINNING_ROD_UNITS } from "../../../internal/handheld-accessories/SPINNING_ROD_UNITS";
import { createSpinningRodArchetype } from "../../../internal/handheld-accessories/createSpinningRodArchetype";

/** Constructs the spinning rod archetype from its recipe. */
export namespace AutoMovieArchetypeSpinningRod {
  /**
   * A spinning rod with its reel: the rod standing on its butt along `+Y`, the
   * reel hanging under it toward `-Z` just above the grip, its handle on the
   * left (`-X`) turning about the reel's axis across the rod.
   *
   * - `grip`: the rod's grip the rod hand takes.
   * - `tip`: the rod's end the line runs from.
   * - `crank`: the reel's handle articulation, turning in degrees about its
   *   frame's `+Y`, the axis across the rod; the arm and the knob turn with
   *   it.
   * - `handle`: the knob the other hand turns, riding `crank`.
   *
   * @param params Measured dimensions in metres and mass in kilograms.
   * @param seed Optional draw identity.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSpinningRod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpinningRod.Affordance,
    AutoMovieArchetypeSpinningRod.Dimension
  > {
    return createSpinningRodArchetype(params, seed);
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y` with the reel
   * under it toward `-Z`:
   *
   * - `grip`: the rod's lowest 0.12 m from the butt, a handle the rod hand holds
   *   in a power grip round its measured diameter. Its frame sits on the axis at the grip's
   *   middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about it is
   *   the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, where the line leaves.
   * - `crank`: the reel's handle articulation at its hub on the reel's `-X` side,
   *   turning without limit about its `+Y` axis along `-X`, in degrees; the arm
   *   and the knob turn with it.
   * - `handle`: the knob at the arm's end, `crank` below the hub at rest, a 25 mm
   *   handle the other hand turns in a precision grip round its 16 mm, with
   *   `+X` along `X` and `+Y` toward `-Z`. It rides `crank`.
   */
  export type Affordance = "grip" | "tip" | "crank" | "handle";

  /**
   * The dimensions supplied by the author. `retrieve` is the line
   * the reel takes up per turn of the handle: it shapes no part, and the model
   * records it in `dimensions` for whoever pays the line in.
   */
  export type Dimension = "length" | "mass" | "retrieve" | "crank" | "gripDiameter" | "maximumLength";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SPINNING_ROD_UNITS;

  /** The dimensions fixed by the author, and an optional scene id. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** Maximum installed rod length permitted by this setup. */
    maximumLength: number;
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

}
