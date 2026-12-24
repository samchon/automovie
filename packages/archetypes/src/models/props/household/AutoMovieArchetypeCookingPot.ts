import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createCookingPotArchetype } from "../../../internal/container-geometry/createCookingPotArchetype";
import { type AutoMovieArchetypeVessel } from "../container/AutoMovieArchetypeVessel";

/** Constructs a steel saucepan or stockpot, open or lidded, with its handles. */
export namespace AutoMovieArchetypeCookingPot {
  /**
   * Build a floor-supported steel cooking vessel, open unless `lid` closes it.
   *
   * The saucepan's grip extends along `+X`. Stockpot grips run along
   * Z on opposite X sides and have two attachments to the wall. Both forms
   * expose an upward rim and supported inner floor.
   *
   * @param params Required saucepan or stockpot kind, its mass, and optional
   *   scene ID, sizes, build and lid. The ID defaults to the kind.
   * @param seed Numeric seed for an omitted mass. Without it an omitted mass
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeCookingPot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCookingPot.Affordance,
    AutoMovieArchetypeCookingPot.Dimension
  > {
    return createCookingPotArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `saucepan`: a saucepan with a single long handle.
   * - `stockpot`: a stockpot with two attached side handles.
   */
  export type Kind = "saucepan" | "stockpot";

  /**
   * Outside vessel span and rim height in metres, and assembled size-specific
   * mass in kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /**
   * Opening `rim` and floor `inside`, plus one `handle` or opposed `leftHandle`
   * and `rightHandle`. A `lid` adds the knob `lid` and its rise `lift`.
   */
  export type Affordance =
    | "handle"
    | "inside"
    | "leftHandle"
    | "rightHandle"
    | "rim"
    | "lid"
    | "lift";

  /** A pot by its kind: `saucepan` or `stockpot`, its sizes, build and lid. */
  export type IParams =
    | AutoMovieArchetypeVessel.IKindParams<"saucepan">
    | AutoMovieArchetypeVessel.IKindParams<"stockpot">;

  /** The two cooking-pot shapes in saucepan then stockpot order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    saucepan: true,
    stockpot: true,
  });
}
